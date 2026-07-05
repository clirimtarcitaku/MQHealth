using System.Text.Json.Serialization;
using FluentValidation;
using MediatR;
using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;
using MQHealth.Server.Application.Common;
using MQHealth.Server.Application.DTOs;
using MQHealth.Server.Domain.Entities;
using MQHealth.Server.Domain.Enums;
using MQHealth.Server.Infrastructure.Persistance;

namespace MQHealth.Server.Features.Users.Commands;

public class UpdateUserStatus
{
    public class Command : IRequest<Result<MessageDto>>
    {
        public Guid UserId { get; set; }
        public UserStatus Status { get; set; }

        [JsonIgnore]
        public Guid? ApprovedByUserId { get; set; }
    }

    public class CommandValidator : AbstractValidator<Command>
    {
        public CommandValidator()
        {
            RuleFor(x => x.UserId)
                .NotEmpty()
                .WithMessage("User id is required.");

            RuleFor(x => x.Status)
                .IsInEnum()
                .WithMessage("Invalid user status.");
        }
    }

    public class CommandHandler(
        UserManager<User> userManager,
        AppDbContext dbContext)
        : IRequestHandler<Command, Result<MessageDto>>
    {
        private readonly UserManager<User> _userManager = userManager;
        private readonly AppDbContext _dbContext = dbContext;

        public async Task<Result<MessageDto>> Handle(
            Command command,
            CancellationToken cancellationToken)
        {
            var user =
                await _userManager.FindByIdAsync(command.UserId.ToString());

            if (user == null)
            {
                return Result<MessageDto>.Failure(
                    ApiErrorCode.NotFound,
                    "User not found.");
            }

            if (user.Status == command.Status)
            {
                return Result<MessageDto>.Failure(
                    ApiErrorCode.Conflict,
                    $"User is already {command.Status.ToString().ToLower()}.");
            }

            await using var transaction =
                await _dbContext.Database.BeginTransactionAsync(cancellationToken);

            user.Status = command.Status;
            user.UpdatedAt = DateTime.UtcNow;

            var updateResult =
                await _userManager.UpdateAsync(user);

            if (!updateResult.Succeeded)
            {
                return Result<MessageDto>.Failure(
                    ApiErrorCode.BadRequest,
                    "Could not update user status.",
                    updateResult.Errors
                        .Select(x => x.Description)
                        .ToList());
            }

            await UpdateHospitalMembershipStatusAsync(
                user,
                command.Status,
                command.ApprovedByUserId,
                cancellationToken);

            if (command.Status == UserStatus.Approved)
            {
                var roleName = user.Role.ToString();

                var currentRoles =
                    await _userManager.GetRolesAsync(user);

                if (!currentRoles.Contains(roleName))
                {
                    var addRoleResult =
                        await _userManager.AddToRoleAsync(user, roleName);

                    if (!addRoleResult.Succeeded)
                    {
                        return Result<MessageDto>.Failure(
                            ApiErrorCode.BadRequest,
                            "User was approved, but role could not be assigned.",
                            addRoleResult.Errors
                                .Select(x => x.Description)
                                .ToList());
                    }
                }

                await EnsureProfileExistsAsync(user, cancellationToken);
            }

            if (command.Status is UserStatus.Pending or UserStatus.Rejected)
            {
                var currentRoles =
                    await _userManager.GetRolesAsync(user);

                if (currentRoles.Any())
                {
                    var removeRolesResult =
                        await _userManager.RemoveFromRolesAsync(
                            user,
                            currentRoles);

                    if (!removeRolesResult.Succeeded)
                    {
                        return Result<MessageDto>.Failure(
                            ApiErrorCode.BadRequest,
                            "User status was updated, but roles could not be removed.",
                            removeRolesResult.Errors
                                .Select(x => x.Description)
                                .ToList());
                    }
                }
            }

            await _dbContext.SaveChangesAsync(cancellationToken);
            await transaction.CommitAsync(cancellationToken);

            return Result<MessageDto>.Success(new MessageDto
            {
                Message = command.Status switch
                {
                    UserStatus.Pending =>
                        "User status changed to pending successfully.",

                    UserStatus.Approved =>
                        "User approved successfully.",

                    UserStatus.Rejected =>
                        "User rejected successfully.",

                    _ =>
                        "User status updated successfully."
                }
            });
        }

        private async Task UpdateHospitalMembershipStatusAsync(
            User user,
            UserStatus status,
            Guid? approvedByUserId,
            CancellationToken cancellationToken)
        {
            if (user.Role == UserRole.Admin)
            {
                return;
            }

            var membership =
                await _dbContext.UserHospitalMemberships
                    .FirstOrDefaultAsync(
                        x => x.UserId == user.Id && x.IsPrimary,
                        cancellationToken);

            if (membership == null)
            {
                throw new InvalidOperationException(
                    "User does not have a primary hospital membership.");
            }

            membership.Status = status;
            membership.Role = user.Role;

            if (status == UserStatus.Approved)
            {
                membership.ApprovedAt = DateTime.UtcNow;
                membership.ApprovedByUserId = approvedByUserId;
                return;
            }

            membership.ApprovedAt = null;
            membership.ApprovedByUserId = null;
        }

        private async Task EnsureProfileExistsAsync(
            User user,
            CancellationToken cancellationToken)
        {
            var now = DateTime.UtcNow;

            if (user.Role == UserRole.Doctor)
            {
                var profileExists =
                    await _dbContext.DoctorProfiles
                        .AnyAsync(
                            x => x.UserId == user.Id,
                            cancellationToken);

                if (!profileExists)
                {
                    _dbContext.DoctorProfiles.Add(new DoctorProfile
                    {
                        Id = Guid.NewGuid(),
                        UserId = user.Id,
                        IsCompleted = false,
                        CreatedAt = now,
                        UpdatedAt = now
                    });
                }

                return;
            }

            if (user.Role == UserRole.Patient)
            {
                var profileExists =
                    await _dbContext.PatientProfiles
                        .AnyAsync(
                            x => x.UserId == user.Id,
                            cancellationToken);

                if (!profileExists)
                {
                    _dbContext.PatientProfiles.Add(new PatientProfile
                    {
                        Id = Guid.NewGuid(),
                        UserId = user.Id,
                        IsCompleted = false,
                        CreatedAt = now,
                        UpdatedAt = now
                    });
                }
            }
        }
    }
}