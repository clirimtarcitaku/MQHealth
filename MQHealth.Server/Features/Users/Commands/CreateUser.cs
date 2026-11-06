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

public class CreateUser
{
    public class Command : IRequest<Result<MessageDto>>, IAuditable
    {
        Guid? IAuditable.AuditTargetId => null;

        public required string FirstName { get; set; }
        public required string LastName { get; set; }
        public required string Email { get; set; }
        public required string Password { get; set; }
        public string? HomeAddress { get; set; }
        public required UserRole Role { get; set; }
        public required Guid HospitalId { get; set; }

        [JsonIgnore]
        public Guid CreatedByUserId { get; set; }
    }

    public class CommandValidator : AbstractValidator<Command>
    {
        public CommandValidator()
        {
            RuleFor(x => x.FirstName)
                .NotEmpty()
                    .WithMessage("First name is required.")
                .MaximumLength(50)
                    .WithMessage("First name cannot exceed 50 characters.");

            RuleFor(x => x.LastName)
                .NotEmpty()
                    .WithMessage("Last name is required.")
                .MaximumLength(50)
                    .WithMessage("Last name cannot exceed 50 characters.");

            RuleFor(x => x.Email)
                .NotEmpty()
                    .WithMessage("Email is required.")
                .EmailAddress()
                    .WithMessage("Invalid email format.");

            RuleFor(x => x.Password)
                .NotEmpty()
                    .WithMessage("Initial password is required.")
                .MinimumLength(8)
                    .WithMessage("Initial password must be at least 8 characters long.");

            RuleFor(x => x.HomeAddress)
                .MaximumLength(250)
                    .WithMessage("Address cannot exceed 250 characters.")
                .When(x => !string.IsNullOrWhiteSpace(x.HomeAddress));

            RuleFor(x => x.Role)
                .IsInEnum()
                    .WithMessage("Invalid user role.");

            RuleFor(x => x.Role)
                .NotEqual(UserRole.Admin)
                    .WithMessage("Admin accounts cannot be created this way.");

            RuleFor(x => x.HospitalId)
                .NotEmpty()
                    .WithMessage("Hospital is required.");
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
            Command request,
            CancellationToken cancellationToken)
        {
            var email = request.Email.Trim();

            var existingUser =
                await _userManager.FindByEmailAsync(email);

            if (existingUser != null)
            {
                return Result<MessageDto>.Failure(
                    ApiErrorCode.Conflict,
                    "Email already exists.");
            }

            var hospital =
                await _dbContext.Hospitals
                    .FirstOrDefaultAsync(
                        x => x.Id == request.HospitalId,
                        cancellationToken);

            if (hospital == null)
            {
                return Result<MessageDto>.Failure(
                    ApiErrorCode.NotFound,
                    "Hospital not found.");
            }

            if (!hospital.IsActive)
            {
                return Result<MessageDto>.Failure(
                    ApiErrorCode.BadRequest,
                    "Selected hospital is not active.");
            }

            await using var transaction =
                await _dbContext.Database.BeginTransactionAsync(cancellationToken);

            var now = DateTime.UtcNow;

            var user = new User
            {
                FirstName = request.FirstName.Trim(),
                LastName = request.LastName.Trim(),
                Email = email,
                UserName = email,
                HomeAddress = string.IsNullOrWhiteSpace(request.HomeAddress)
                    ? null
                    : request.HomeAddress.Trim(),
                Role = request.Role,
                // Creating the account is the admin's approval.
                Status = UserStatus.Approved,
                MustChangePassword = true,
                ProfilePictureUrl = null,
                ProfilePictureFileName = null,
                CreatedAt = now,
                UpdatedAt = now
            };

            var createUserResult =
                await _userManager.CreateAsync(user, request.Password);

            if (!createUserResult.Succeeded)
            {
                return Result<MessageDto>.Failure(
                    ApiErrorCode.BadRequest,
                    "Could not create user.",
                    createUserResult.Errors
                        .Select(x => x.Description)
                        .ToList());
            }

            var addRoleResult =
                await _userManager.AddToRoleAsync(user, request.Role.ToString());

            if (!addRoleResult.Succeeded)
            {
                return Result<MessageDto>.Failure(
                    ApiErrorCode.BadRequest,
                    "Could not assign the user's role.",
                    addRoleResult.Errors
                        .Select(x => x.Description)
                        .ToList());
            }

            var membership = new UserHospitalMembership
            {
                Id = Guid.NewGuid(),
                UserId = user.Id,
                HospitalId = hospital.Id,
                IsPrimary = true,
                RequestedAt = now,
                ApprovedAt = now,
                ApprovedByUserId = request.CreatedByUserId == Guid.Empty
                    ? null
                    : request.CreatedByUserId
            };

            _dbContext.UserHospitalMemberships.Add(membership);

            await RoleProfiles.AddMissingAsync(_dbContext, user, cancellationToken);

            await _dbContext.SaveChangesAsync(cancellationToken);
            await transaction.CommitAsync(cancellationToken);

            return Result<MessageDto>.Success(new MessageDto
            {
                Message = "User created. Share the initial password; they will be asked to change it on first login."
            });
        }
    }
}
