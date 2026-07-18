using FluentValidation;
using MediatR;
using Microsoft.EntityFrameworkCore;
using MQHealth.Server.Application.Common;
using MQHealth.Server.Application.DTOs;
using MQHealth.Server.Infrastructure.Persistance;

namespace MQHealth.Server.Features.Patient.Queries;

/// <summary>
/// Query to get all devices assigned to the current patient
/// </summary>
public class GetPatientDevices
{
    public class Query : IRequest<Result<List<PatientDeviceDto>>>
    {
        /// <summary>
        /// The current user ID from JWT token (must own a PatientProfile)
        /// </summary>
        public Guid CurrentUserId { get; set; }
    }

    public class QueryValidator : AbstractValidator<Query>
    {
        public QueryValidator()
        {
            RuleFor(x => x.CurrentUserId)
                .NotEmpty()
                .WithMessage("Current user id is required.");
        }
    }

    public class QueryHandler(AppDbContext context)
        : IRequestHandler<Query, Result<List<PatientDeviceDto>>>
    {
        private readonly AppDbContext _context = context;

        public async Task<Result<List<PatientDeviceDto>>> Handle(
            Query request,
            CancellationToken cancellationToken)
        {
            // Get the patient profile for the current user
            var patientProfile = await _context.PatientProfiles
                .AsNoTracking()
                .Where(x => x.UserId == request.CurrentUserId)
                .FirstOrDefaultAsync(cancellationToken);

            if (patientProfile == null)
            {
                return Result<List<PatientDeviceDto>>.Failure(
                    ApiErrorCode.NotFound,
                    "Patient profile not found.");
            }

            // Get all devices assigned to this patient
            var devices = await _context.MedicalDevices
                .AsNoTracking()
                .Where(x => x.PatientProfileId == patientProfile.Id)
                .Select(x => new PatientDeviceDto
                {
                    Id = x.Id,
                    DeviceIdentifier = x.DeviceIdentifier,
                    Name = x.Name,
                    DeviceType = x.DeviceType.ToString(),
                    IsActive = x.IsActive,
                    LastHeartRateBpm = x.HealthMetricReadings
                        .Where(m => m.HeartRateBpm.HasValue)
                        .OrderByDescending(m => m.MeasuredAtUtc)
                        .Select(m => m.HeartRateBpm)
                        .FirstOrDefault(),
                    LastBodyTemperatureCelsius = x.HealthMetricReadings
                        .Where(m => m.BodyTemperatureCelsius.HasValue)
                        .OrderByDescending(m => m.MeasuredAtUtc)
                        .Select(m => m.BodyTemperatureCelsius)
                        .FirstOrDefault(),
                    LastReadingAtUtc = x.HealthMetricReadings
                        .OrderByDescending(m => m.MeasuredAtUtc)
                        .Select(m => (DateTime?)m.MeasuredAtUtc)
                        .FirstOrDefault(),
                    TotalReadingsCount = x.HealthMetricReadings.Count
                })
                .ToListAsync(cancellationToken);

            return Result<List<PatientDeviceDto>>.Success(devices);
        }
    }
}
