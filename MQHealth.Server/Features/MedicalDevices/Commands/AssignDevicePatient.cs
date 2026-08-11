using FluentValidation;
using MediatR;
using Microsoft.EntityFrameworkCore;
using MQHealth.Server.Application.Common;
using MQHealth.Server.Application.DTOs;
using MQHealth.Server.Infrastructure.Persistance;

namespace MQHealth.Server.Features.MedicalDevices.Commands;

public class AssignDevicePatient
{
    public class Command : IRequest<Result<MessageDto>>
    {
        public Guid Id { get; set; }
        public Guid HospitalId { get; set; }
        public Guid PatientProfileId { get; set; }
    }

    public class CommandValidator : AbstractValidator<Command>
    {
        public CommandValidator()
        {
            RuleFor(x => x.Id)
                .NotEmpty()
                .WithMessage("Device ID is required.");

            RuleFor(x => x.HospitalId)
                .NotEmpty()
                .WithMessage("Hospital ID is required.");

            RuleFor(x => x.PatientProfileId)
                .NotEmpty()
                .WithMessage("Patient is required.");
        }
    }

    public class CommandHandler(AppDbContext dbContext)
        : IRequestHandler<Command, Result<MessageDto>>
    {
        private readonly AppDbContext _dbContext = dbContext;

        public async Task<Result<MessageDto>> Handle(
            Command request,
            CancellationToken cancellationToken)
        {
            // Verify hospital exists
            var hospitalExists = await _dbContext.Hospitals
                .AnyAsync(x => x.Id == request.HospitalId && x.IsActive, cancellationToken);

            if (!hospitalExists)
            {
                return Result<MessageDto>.Failure(
                                    ApiErrorCode.NotFound,
                                    "Hospital not found or is inactive.");
            }

            // Get device
            var device = await _dbContext.MedicalDevices
                .FirstOrDefaultAsync(x => x.Id == request.Id && x.HospitalId == request.HospitalId, cancellationToken);

            if (device == null)
            {
                return Result<MessageDto>.Failure(
                                    ApiErrorCode.NotFound,
                                    "Device not found in this hospital.");
            }

            // Verify patient exists and belongs to this hospital
            var patientBelongsToHospital = await _dbContext.PatientProfiles
                .AnyAsync(x =>
                    x.Id == request.PatientProfileId &&
                    x.User.HospitalMemberships.Any(m => m.HospitalId == request.HospitalId),
                    cancellationToken);

            if (!patientBelongsToHospital)
            {
                return Result<MessageDto>.Failure(
                                    ApiErrorCode.NotFound,
                                    "Patient not found in this hospital.");
            }

            device.PatientProfileId = request.PatientProfileId;
            device.UpdatedAt = DateTime.UtcNow;

            _dbContext.MedicalDevices.Update(device);
            await _dbContext.SaveChangesAsync(cancellationToken);

            return Result<MessageDto>.Success(new MessageDto { Message = "Device assigned to patient successfully." });
        }
    }
}
