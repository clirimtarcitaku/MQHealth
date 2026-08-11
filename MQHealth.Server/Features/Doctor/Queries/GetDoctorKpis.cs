using MediatR;
using Microsoft.EntityFrameworkCore;
using MQHealth.Server.Application.Common;
using MQHealth.Server.Application.DTOs;
using MQHealth.Server.Domain.Entities;
using MQHealth.Server.Domain.Enums;
using MQHealth.Server.Infrastructure.Persistance;

namespace MQHealth.Server.Features.Doctor.Queries;
public class GetDoctorKpis
{
    public class Query : IRequest<Result<DoctorKpisDto>>
    {
        public Guid CurrentUserId { get; set; }
        public bool ActiveOnly { get; set; } = true;
        public Guid? PatientProfileId { get; set; }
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
                .FirstOrDefaultAsync(
                    x => x.UserId == request.CurrentUserId,
                    cancellationToken);

            if (doctorProfile == null)
            {
                return Result<DoctorKpisDto>.Failure(
                    ApiErrorCode.NotFound,
                    "Doctor profile not found.");
            }

            var assignmentQuery = _context.CareAssignments
                .AsNoTracking()
                .Where(x =>
                    x.DoctorProfileId == doctorProfile.Id);

            if (request.ActiveOnly)
            {
                assignmentQuery = assignmentQuery
                    .Where(x => x.Status == CareAssignmentStatus.Active);
            }

            if (request.HospitalId.HasValue)
            {
                assignmentQuery = assignmentQuery
                    .Where(x => x.HospitalId == request.HospitalId.Value);
            }

            if (request.PatientProfileId.HasValue)
            {
                assignmentQuery = assignmentQuery
                    .Where(x =>
                        x.PatientProfileId == request.PatientProfileId.Value);
            }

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

            var dateFrom = DateTime.SpecifyKind(
                request.DateFromUtc,
                DateTimeKind.Utc);
            var dateTo = DateTime.SpecifyKind(
                request.DateToUtc,
                DateTimeKind.Utc);

            var windows = await assignmentQuery
                .Select(a => new CareAssignmentWindow(
                    a.PatientProfileId, a.HospitalId, a.AssignedAt, a.EndedAt))
                .ToListAsync(cancellationToken);

            // A metric only counts toward this doctor's KPIs if it falls
            // within a care-assignment window the doctor actually had with
            // that patient — never the patient's full history. Built as a
            // flat OR predicate over the (small) window list instead of a
            // correlated EXISTS subquery against the assignments table.
            var windowPredicate =
                CareAssignmentWindowPredicateBuilder.Build<PatientHealthMetric>(windows);

            var metrics = await _context.PatientHealthMetrics
                .AsNoTracking()
                .Where(m => m.MeasuredAtUtc >= dateFrom && m.MeasuredAtUtc <= dateTo)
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

            if (assignedPatientIds.Count == 1)
            {
                // "Live" is always as-of now, so only surface it if the
                // doctor currently has an unended, active assignment
                // covering this patient — an ended/future assignment must
                // never leak present-day data. Checked as a plain, cheap
                // lookup against the small assignments table rather than a
                // subquery correlated against PatientHealthStates.
                var currentlyActiveHospitalIds = await _context.CareAssignments
                    .AsNoTracking()
                    .Where(a =>
                        a.DoctorProfileId == doctorProfile.Id &&
                        a.PatientProfileId == assignedPatientIds[0] &&
                        a.Status == CareAssignmentStatus.Active &&
                        a.EndedAt == null)
                    .Select(a => a.HospitalId)
                    .ToListAsync(cancellationToken);

                if (currentlyActiveHospitalIds.Count > 0)
                {
                    var liveState = await _context.PatientHealthStates
                        .AsNoTracking()
                        .Where(x =>
                            x.PatientProfileId == assignedPatientIds[0] &&
                            currentlyActiveHospitalIds.Contains(x.HospitalId))
                        .OrderByDescending(x => x.MeasuredAtUtc)
                        .FirstOrDefaultAsync(cancellationToken);

                    if (liveState != null)
                    {
                        liveHeartRate = liveState.HeartRateBpm;

                        liveTemperature = liveState.BodyTemperatureCelsius;

                        liveMeasuredAt = liveState.MeasuredAtUtc;
                    }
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
                PatientCount = assignedPatientIds.Count,
                DateRangeFrom = request.DateFromUtc,
                DateRangeTo = request.DateToUtc
            };


            return Result<DoctorKpisDto>.Success(result);
        }
    }
}