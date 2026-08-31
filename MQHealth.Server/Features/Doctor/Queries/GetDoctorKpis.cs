using MediatR;
using Microsoft.EntityFrameworkCore;
using MQHealth.Server.Application.Common;
using MQHealth.Server.Application.DTOs;
using MQHealth.Server.Domain.Entities;
using MQHealth.Server.Domain.Enums;
using MQHealth.Server.Infrastructure.Persistance;

namespace MQHealth.Server.Features.Doctor.Queries;

/// <summary>
/// Returns aggregate KPIs for the data captured during one specific care
/// assignment between the requesting doctor and a patient.
/// </summary>
public class GetDoctorKpis
{
    public class Query : IRequest<Result<DoctorKpisDto>>
    {
        public Guid CurrentUserId { get; set; }
        public Guid CareAssignmentId { get; set; }
    }

    public class QueryHandler(AppDbContext context)
        : IRequestHandler<Query, Result<DoctorKpisDto>>
    {
        private readonly AppDbContext _context = context;

        public async Task<Result<DoctorKpisDto>> Handle(
            Query request,
            CancellationToken cancellationToken)
        {
            var doctorProfile = await _context.DoctorProfiles
                .AsNoTracking()
                .FirstOrDefaultAsync(
                    x => x.UserId == request.CurrentUserId,
                    cancellationToken);

            if (doctorProfile == null)
            {
                return Result<DoctorKpisDto>.Failure(
                    ApiErrorCode.NotFound,
                    "Doctor profile not found.");
            }

            var assignment = await _context.CareAssignments
                .AsNoTracking()
                .FirstOrDefaultAsync(
                    x => x.Id == request.CareAssignmentId && x.DoctorProfileId == doctorProfile.Id,
                    cancellationToken);

            if (assignment == null)
            {
                return Result<DoctorKpisDto>.Failure(
                    ApiErrorCode.NotFound,
                    "Care assignment not found.");
            }

            var dateFrom = DateTime.SpecifyKind(assignment.AssignedAt, DateTimeKind.Utc);
            var dateTo = assignment.EndedAt.HasValue
                ? DateTime.SpecifyKind(assignment.EndedAt.Value, DateTimeKind.Utc)
                : DateTime.UtcNow;

            var window = new CareAssignmentWindow(
                assignment.PatientProfileId, assignment.HospitalId, assignment.AssignedAt, assignment.EndedAt);

            // A metric only counts toward this assignment's KPIs if it falls
            // within its window - never the patient's full history.
            var windowPredicate =
                CareAssignmentWindowPredicateBuilder.Build<PatientHealthMetric>([window]);

            var metrics = await _context.PatientHealthMetrics
                .AsNoTracking()
                .Where(windowPredicate)
                .ToListAsync(cancellationToken);

            var heartRateValues = metrics
                .Where(x => x.HeartRateBpm.HasValue)
                .Select(x => x.HeartRateBpm!.Value)
                .ToList();

            var temperatureValues = metrics
                .Where(x => x.BodyTemperatureCelsius.HasValue)
                .Select(x => x.BodyTemperatureCelsius!.Value)
                .ToList();

            // Latest heart rate reading
            var lastHeartRate = metrics.OrderByDescending(x => x.MeasuredAtUtc).Select(x => new {x.HeartRateBpm, x.MeasuredAtUtc}).FirstOrDefault(x => x.HeartRateBpm.HasValue);

            // Latest temperature reading
            var lastTemperature = metrics.OrderByDescending(x => x.MeasuredAtUtc).Select(x => new { x.BodyTemperatureCelsius, x.MeasuredAtUtc }).FirstOrDefault(x => x.BodyTemperatureCelsius.HasValue);

            int? liveHeartRate = null;

            decimal? liveTemperature = null;

            DateTime? liveMeasuredAt = null;

            // "Live" is always as-of now, so only surface it if THIS
            // assignment is currently active and unended - an ended
            // assignment must never leak present-day data, even if the
            // doctor happens to have a newer, different active assignment
            // with the same patient.
            if (assignment.Status == CareAssignmentStatus.Active && assignment.EndedAt == null)
            {
                var liveState = await _context.PatientHealthStates
                    .AsNoTracking()
                    .Where(x =>
                        x.PatientProfileId == assignment.PatientProfileId &&
                        x.HospitalId == assignment.HospitalId)
                    .OrderByDescending(x => x.MeasuredAtUtc)
                    .FirstOrDefaultAsync(cancellationToken);

                if (liveState != null)
                {
                    liveHeartRate = liveState.HeartRateBpm;

                    liveTemperature = liveState.BodyTemperatureCelsius;

                    liveMeasuredAt = liveState.MeasuredAtUtc;
                }
            }

            var result = new DoctorKpisDto
            {
                AverageHeartRateBpm = heartRateValues.Count > 0
                    ? (decimal)heartRateValues.Average()
                    : null,
                AverageBodyTemperatureCelsius = temperatureValues.Count > 0
                    ? temperatureValues.Average()
                    : null,
                MinHeartRateBpm = heartRateValues.Count > 0
                    ? heartRateValues.Min()
                    : null,
                MaxHeartRateBpm = heartRateValues.Count > 0
                    ? heartRateValues.Max()
                    : null,
                MinBodyTemperatureCelsius = temperatureValues.Count > 0
                    ? temperatureValues.Min()
                    : null,
                MaxBodyTemperatureCelsius = temperatureValues.Count > 0
                    ? temperatureValues.Max()
                    : null,
                LastHeartRateBpm = lastHeartRate?.HeartRateBpm,
                LastHeartRateReadingAt = lastHeartRate?.MeasuredAtUtc,
                LastBodyTemperatureCelsius = lastTemperature?.BodyTemperatureCelsius,
                LastTemperatureReadingAt = lastTemperature?.MeasuredAtUtc,
                LiveHeartRateBpm = liveHeartRate,
                LiveBodyTemperatureCelsius = liveTemperature,
                LiveMeasuredAt = liveMeasuredAt,
                TotalReadingsCount = metrics.Count,
                PatientCount = 1,
                DateRangeFrom = dateFrom,
                DateRangeTo = dateTo
            };

            return Result<DoctorKpisDto>.Success(result);
        }
    }
}
