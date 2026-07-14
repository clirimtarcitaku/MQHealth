using System.Text.Json.Serialization;
using FluentValidation;
using MediatR;
using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;
using MQHealth.Server.Application.Common;
using MQHealth.Server.Application.DTOs;
using MQHealth.Server.Application.Extensions;
using MQHealth.Server.Domain.Entities;
using MQHealth.Server.Domain.Enums;
using MQHealth.Server.Infrastructure.Persistance;

namespace MQHealth.Server.Features.Patient.Commands;

public class CompletePatientProfile
{
    public class Command : IRequest<Result<MessageDto>>
    {
        [JsonIgnore]
        public Guid UserId { get; set; }

        public DateOnly? DateOfBirth { get; set; }
        public Gender? Gender { get; set; }

        public string EmergencyContactName { get; set; } = string.Empty;
        public string EmergencyContactPhone { get; set; } = string.Empty;
    }

    public class CommandValidator : AbstractValidator<Command>
    {
        public CommandValidator()
        {
            RuleFor(x => x.UserId)
                .NotEmpty()
                .WithMessage("User id is required.");

            RuleFor(x => x.DateOfBirth)
                .NotNull()
                .WithMessage("Date of birth is required.");

            RuleFor(x => x.DateOfBirth)
                .Must(x =>
                    x == null ||
                    x.Value < DateOnly.FromDateTime(DateTime.UtcNow))
                .WithMessage("Date of birth must be in the past.");

            RuleFor(x => x.Gender)
                .NotNull()
                .WithMessage("Gender is required.")
                .IsValidEnum(typeof(Gender))
                .WithMessage("Invalid gender.");

            RuleFor(x => x.EmergencyContactName)
                .NotEmpty()
                .WithMessage("Emergency contact name is required.")
                .MaximumLength(150)
                .WithMessage("Emergency contact name cannot exceed 150 characters.");

            RuleFor(x => x.EmergencyContactPhone)
                .NotEmpty()
                .WithMessage("Emergency contact phone is required.")
                .MaximumLength(50)
                .WithMessage("Emergency contact phone cannot exceed 50 characters.");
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

            if (user.Status != UserStatus.Approved)
            {
                return Result<MessageDto>.Failure(
                    ApiErrorCode.Forbidden,
                    "Account is not approved.");
            }

            if (user.Role != UserRole.Patient)
            {
                return Result<MessageDto>.Failure(
                    ApiErrorCode.Forbidden,
                    "Only patients can complete a patient profile.");
            }

            var patientProfile =
                await _dbContext.PatientProfiles
                    .FirstOrDefaultAsync(
                        x => x.UserId == user.Id,
                        cancellationToken);

            var now = DateTime.UtcNow;

            if (patientProfile == null)
            {
                patientProfile = new PatientProfile
                {
                    Id = Guid.NewGuid(),
                    UserId = user.Id,
                    CreatedAt = now
                };

                _dbContext.PatientProfiles.Add(patientProfile);
            }

            patientProfile.DateOfBirth = command.DateOfBirth;
            patientProfile.Gender = command.Gender;
            patientProfile.EmergencyContactName =
                command.EmergencyContactName.Trim();
            patientProfile.EmergencyContactPhone =
                command.EmergencyContactPhone.Trim();
            patientProfile.IsCompleted = true;
            patientProfile.UpdatedAt = now;

            await _dbContext.SaveChangesAsync(cancellationToken);

            return Result<MessageDto>.Success(new MessageDto
            {
                Message = "Patient profile completed successfully."
            });
        }
    }
}