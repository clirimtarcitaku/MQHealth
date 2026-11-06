using FluentValidation;
using MediatR;
using Microsoft.EntityFrameworkCore;
using MQHealth.Server.Application.Common;
using MQHealth.Server.Application.DTOs;
using MQHealth.Server.Infrastructure.Persistance;

namespace MQHealth.Server.Features.MedicalDevices.Commands;

public class DeleteDevice
{
    public class Command : IRequest<Result<MessageDto>>, IAuditable
    {
        Guid? IAuditable.AuditTargetId => Id;

        public Guid Id { get; set; }
        public Guid HospitalId { get; set; }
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

            // Get device with related data
            var device = await _dbContext.MedicalDevices
                .Include(x => x.HealthMetricReadings)
                .FirstOrDefaultAsync(x => x.Id == request.Id && x.HospitalId == request.HospitalId, cancellationToken);

            if (device == null)
            {
                return Result<MessageDto>.Failure(
                                    ApiErrorCode.NotFound,
                                    "Device not found in this hospital.");
            }

            // Remove related health metrics first
            if (device.HealthMetricReadings.Count > 0)
            {
                _dbContext.PatientHealthMetrics.RemoveRange(device.HealthMetricReadings);
            }

            // Permanent delete
            _dbContext.MedicalDevices.Remove(device);
            await _dbContext.SaveChangesAsync(cancellationToken);

            return Result<MessageDto>.Success(new MessageDto { Message = "Device and all associated data deleted permanently." });
        }
    }
}
