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

namespace MQHealth.Server.Features.Doctor.Commands;

public class CompleteDoctorProfile
{
    public class Command : IRequest<Result<MessageDto>>
    {
        [JsonIgnore]
        public Guid UserId { get; set; }

        public string Specialty { get; set; } = string.Empty;
        public string LicenseNumber { get; set; } = string.Empty;
        public string? Biography { get; set; }
    }

    public class CommandValidator : AbstractValidator<Command>
    {
        public CommandValidator()
        {
            RuleFor(x => x.UserId)
                .NotEmpty()
                .WithMessage("User id is required.");

            RuleFor(x => x.Specialty)
                .NotEmpty()
                    .WithMessage("Specialty is required.")
                .MaximumLength(150)
                    .WithMessage("Specialty cannot exceed 150 characters.");

            RuleFor(x => x.LicenseNumber)
                .NotEmpty()
                    .WithMessage("License number is required.")
                .MaximumLength(100)
                    .WithMessage("License number cannot exceed 100 characters.");

            RuleFor(x => x.Biography)
                .MaximumLength(1000)
                .WithMessage("Biography cannot exceed 1000 characters.");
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

            if (user.Role != UserRole.Doctor)
            {
                return Result<MessageDto>.Failure(
                    ApiErrorCode.Forbidden,
                    "Only doctors can complete a doctor profile.");
            }

            var specialty = command.Specialty.Trim();
            var licenseNumber = command.LicenseNumber.Trim();
            var biography = command.Biography?.Trim();

            var licenseExists =
                await _dbContext.DoctorProfiles
                    .AnyAsync(
                        x =>
                            x.UserId != user.Id &&
                            x.LicenseNumber == licenseNumber,
                        cancellationToken);

            if (licenseExists)
            {
                return Result<MessageDto>.Failure(
                    ApiErrorCode.Conflict,
                    "License number is already used by another doctor.");
            }

            var doctorProfile =
                await _dbContext.DoctorProfiles
                    .FirstOrDefaultAsync(
                        x => x.UserId == user.Id,
                        cancellationToken);

            var now = DateTime.UtcNow;

            if (doctorProfile == null)
            {
                doctorProfile = new DoctorProfile
                {
                    Id = Guid.NewGuid(),
                    UserId = user.Id,
                    CreatedAt = now
                };

                _dbContext.DoctorProfiles.Add(doctorProfile);
            }

            doctorProfile.Specialty = specialty;
            doctorProfile.LicenseNumber = licenseNumber;
            doctorProfile.Biography = biography;
            doctorProfile.IsCompleted = true;
            doctorProfile.UpdatedAt = now;

            await _dbContext.SaveChangesAsync(cancellationToken);

            return Result<MessageDto>.Success(new MessageDto
            {
                Message = "Doctor profile completed successfully."
            });
        }
    }
}