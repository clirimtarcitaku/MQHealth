using MediatR;
using Microsoft.EntityFrameworkCore;
using MQHealth.Server.Application.Common;
using MQHealth.Server.Application.DTOs;
using MQHealth.Server.Domain.Enums;
using MQHealth.Server.Infrastructure.Persistance;

namespace MQHealth.Server.Features.Doctor.Queries;

/// <summary>
/// Returns aggregate KPIs for the doctor's assigned patients within a date range.
/// When a single patient is selected, also includes live state data from PatientHealthState.
/// </summary>
public class GetDoctorKpis
{
    public class Query : IRequest<Result<DoctorKpisDto>>
    {
        public Guid CurrentUserId { get; set; }

        /// <summary>
        /// If true, only consider Active assignments; false = all assignments.
        /// </summary>
        public bool ActiveOnly { get; set; } = true;

        /// <summary>
        /// Optional: scope to a single patient
        /// </summary>
        public Guid? PatientProfileId { get; set; }

        /// <summary>
        /// Optional: scope to a specific hospital
        /// </summary>
        public Guid? HospitalId { get; set; }

        public DateTime DateFromUtc { get; set; }
        public DateTime DateToUtc { get; set; }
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
                .Where(x => x.UserId == request.CurrentUserId)
                .FirstOrDefaultAsync(cancellationToken);

            if (doctorProfile == null)
            {
                return Result<DoctorKpisDto>.Failure(
                    ApiErrorCode.NotFound,
                    "Doctor profile not found.");
            }

            // Get the set of assigned patient profile IDs
            var assignmentQuery = _context.CareAssignments
                .AsNoTracking()
                .Where(x => x.DoctorProfileId == doctorProfile.Id);

            if (request.ActiveOnly)
                assignmentQuery = assignmentQuery.Where(x => x.Status == CareAssignmentStatus.Active);

            if (request.HospitalId.HasValue)
                assignmentQuery = assignmentQuery.Where(x => x.HospitalId == request.HospitalId.Value);

            if (request.PatientProfileId.HasValue)
                assignmentQuery = assignmentQuery.Where(x => x.PatientProfileId == request.PatientProfileId.Value);

            var assignedPatientIds = await assignmentQuery
                .Select(x => x.PatientProfileId)
                .Distinct()
                .ToListAsync(cancellationToken);

            if (assignedPatientIds.Count == 0)
            {
                return Result<DoctorKpisDto>.Success(new DoctorKpisDto
                {
                    DateRangeFrom = request.DateFromUtc,
                    DateRangeTo = request.DateToUtc
                });
            }

            var dateFrom = DateTime.SpecifyKind(request.DateFromUtc, DateTimeKind.Utc);
            var dateTo = DateTime.SpecifyKind(request.DateToUtc, DateTimeKind.Utc);

            // Metrics in date range
            var metricsQuery = _context.PatientHealthMetrics
                .AsNoTracking()
                .Where(x => assignedPatientIds.Contains(x.PatientProfileId)
                    && x.MeasuredAtUtc >= dateFrom
                    && x.MeasuredAtUtc <= dateTo);

            var metrics = await metricsQuery.ToListAsync(cancellationToken);

            var hrMetrics = metrics.Where(x => x.HeartRateBpm.HasValue).ToList();
            var tempMetrics = metrics.Where(x => x.BodyTemperatureCelsius.HasValue).ToList();

            // Last readings (not restricted to date range)
            var lastHr = await _context.PatientHealthMetrics
                .AsNoTracking()
                .Where(x => assignedPatientIds.Contains(x.PatientProfileId) && x.HeartRateBpm.HasValue)
                .OrderByDescending(x => x.MeasuredAtUtc)
                .FirstOrDefaultAsync(cancellationToken);

            var lastTemp = await _context.PatientHealthMetrics
                .AsNoTracking()
                .Where(x => assignedPatientIds.Contains(x.PatientProfileId) && x.BodyTemperatureCelsius.HasValue)
                .OrderByDescending(x => x.MeasuredAtUtc)
                .FirstOrDefaultAsync(cancellationToken);

            // Live state — only meaningful for a single patient
            int? liveHr = null;
            decimal? liveTemp = null;
            DateTime? liveMeasuredAt = null;

            if (request.PatientProfileId.HasValue)
            {
                var liveState = await _context.PatientHealthStates
                    .AsNoTracking()
                    .Where(x => x.PatientProfileId == request.PatientProfileId.Value)
                    .OrderByDescending(x => x.MeasuredAtUtc)
                    .FirstOrDefaultAsync(cancellationToken);

                if (liveState != null)
                {
                    liveHr = liveState.HeartRateBpm;
                    liveTemp = liveState.BodyTemperatureCelsius;
                    liveMeasuredAt = liveState.MeasuredAtUtc;
                }
            }

            var kpis = new DoctorKpisDto
            {
                AverageHeartRateBpm = hrMetrics.Any()
                    ? (decimal)hrMetrics.Average(x => x.HeartRateBpm!.Value)
                    : null,
                AverageBodyTemperatureCelsius = tempMetrics.Any()
                    ? tempMetrics.Average(x => x.BodyTemperatureCelsius!.Value)
                    : null,
                MinHeartRateBpm = hrMetrics.Any() ? hrMetrics.Min(x => x.HeartRateBpm!.Value) : null,
                MaxHeartRateBpm = hrMetrics.Any() ? hrMetrics.Max(x => x.HeartRateBpm!.Value) : null,
                MinBodyTemperatureCelsius = tempMetrics.Any() ? tempMetrics.Min(x => x.BodyTemperatureCelsius!.Value) : null,
                MaxBodyTemperatureCelsius = tempMetrics.Any() ? tempMetrics.Max(x => x.BodyTemperatureCelsius!.Value) : null,
                LastHeartRateBpm = lastHr?.HeartRateBpm,
                LastHeartRateReadingAt = lastHr?.MeasuredAtUtc,
                LastBodyTemperatureCelsius = lastTemp?.BodyTemperatureCelsius,
                LastTemperatureReadingAt = lastTemp?.MeasuredAtUtc,
                LiveHeartRateBpm = liveHr,
                LiveBodyTemperatureCelsius = liveTemp,
                LiveMeasuredAt = liveMeasuredAt,
                TotalReadingsCount = metrics.Count,
                PatientCount = assignedPatientIds.Count,
                DateRangeFrom = request.DateFromUtc,
                DateRangeTo = request.DateToUtc
            };

            return Result<DoctorKpisDto>.Success(kpis);
        }
    }
}
