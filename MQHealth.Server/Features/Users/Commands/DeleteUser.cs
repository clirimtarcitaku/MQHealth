using FluentValidation;
using MediatR;
using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;
using MQHealth.Server.Application.Common;
using MQHealth.Server.Application.DTOs;
using MQHealth.Server.Domain.Entities;
using MQHealth.Server.Infrastructure.Authentication;
using MQHealth.Server.Infrastructure.Persistance;

namespace MQHealth.Server.Features.Users.Commands;

public class DeleteUser
{
    public class Command : IRequest<Result<MessageDto>>, IAuditable
    {
        Guid? IAuditable.AuditTargetId => Id;

        public Guid Id { get; set; }
        public Guid CurrentUserId { get; set; }
    }

    public class CommandValidator : AbstractValidator<Command>
    {
        public CommandValidator()
        {
            RuleFor(x => x.Id)
                .NotEmpty()
                .WithMessage("User id is required.");
        }
    }

    public class CommandHandler(
        UserManager<User> userManager,
        AppDbContext dbContext,
        IAccessTokenValidator accessTokenValidator)
        : IRequestHandler<Command, Result<MessageDto>>
    {
        private readonly UserManager<User> _userManager = userManager;
        private readonly AppDbContext _dbContext = dbContext;
        private readonly IAccessTokenValidator _accessTokenValidator = accessTokenValidator;

        public async Task<Result<MessageDto>> Handle(
            Command request,
            CancellationToken cancellationToken)
        {
            if (request.Id == request.CurrentUserId)
            {
                return Result<MessageDto>.Failure(
                    ApiErrorCode.Forbidden,
                    "You cannot delete your own account.");
            }

            var user =
                await _userManager.FindByIdAsync(request.Id.ToString());

            if (user == null)
            {
                return Result<MessageDto>.Failure(
                    ApiErrorCode.NotFound,
                    "User not found.");
            }

            if (await HasClinicalDataAsync(user.Id, cancellationToken))
            {
                return Result<MessageDto>.Failure(
                    ApiErrorCode.Conflict,
                    "This user has care assignments, devices or health readings. Reject the user instead of deleting them.");
            }

            await using var transaction =
                await _dbContext.Database.BeginTransactionAsync(cancellationToken);

            await _dbContext.RefreshTokens
                .Where(x => x.UserId == user.Id)
                .ExecuteDeleteAsync(cancellationToken);

            await _dbContext.UserHospitalMemberships
                .Where(x => x.UserId == user.Id)
                .ExecuteDeleteAsync(cancellationToken);

            // Memberships this user approved for others keep their approval date.
            await _dbContext.UserHospitalMemberships
                .Where(x => x.ApprovedByUserId == user.Id)
                .ExecuteUpdateAsync(
                    s => s.SetProperty(x => x.ApprovedByUserId, (Guid?)null),
                    cancellationToken);

            var result =
                await _userManager.DeleteAsync(user);

            if (!result.Succeeded)
            {
                return Result<MessageDto>.Failure(
                    ApiErrorCode.BadRequest,
                    "Could not delete user.",
                    result.Errors
                        .Select(x => x.Description)
                        .ToList());
            }

            await transaction.CommitAsync(cancellationToken);

            _accessTokenValidator.Forget(user.Id);

            return Result<MessageDto>.Success(new MessageDto
            {
                Message = "User deleted successfully."
            });
        }

        private async Task<bool> HasClinicalDataAsync(
            Guid userId,
            CancellationToken cancellationToken)
        {
            var hasDoctorAssignments = await _dbContext.CareAssignments
                .AnyAsync(
                    x => x.DoctorProfile.UserId == userId ||
                         x.AssignedByUserId == userId,
                    cancellationToken);

            if (hasDoctorAssignments)
            {
                return true;
            }

            var patientProfileId = await _dbContext.PatientProfiles
                .Where(x => x.UserId == userId)
                .Select(x => (Guid?)x.Id)
                .FirstOrDefaultAsync(cancellationToken);

            if (patientProfileId == null)
            {
                return false;
            }

            return
                await _dbContext.CareAssignments.AnyAsync(x => x.PatientProfileId == patientProfileId, cancellationToken) ||
                await _dbContext.MedicalDevices.AnyAsync(x => x.PatientProfileId == patientProfileId, cancellationToken) ||
                await _dbContext.PatientHealthMetrics.AnyAsync(x => x.PatientProfileId == patientProfileId, cancellationToken) ||
                await _dbContext.PatientHealthStates.AnyAsync(x => x.PatientProfileId == patientProfileId, cancellationToken);
        }
    }
}
