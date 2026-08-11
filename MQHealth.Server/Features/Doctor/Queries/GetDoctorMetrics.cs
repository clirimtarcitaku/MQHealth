using MediatR;
using Microsoft.EntityFrameworkCore;
using MQHealth.Server.Application.Common;
using MQHealth.Server.Application.DTOs;
using MQHealth.Server.Domain.Entities;
using MQHealth.Server.Domain.Enums;
using MQHealth.Server.Infrastructure.Persistance;

namespace MQHealth.Server.Features.Doctor.Queries;

/// <summary>
/// Returns paginated health metrics for the doctor's assigned patients.
/// </summary>
public class GetDoctorMetrics
{
    public class Query : IRequest<Result<PaginatedPatientHealthMetricsDto>>
    {
        public Guid CurrentUserId { get; set; }
        public bool ActiveOnly { get; set; } = true;
        public Guid? PatientProfileId { get; set; }
        public Guid? HospitalId { get; set; }
        public DateTime? DateFromUtc { get; set; }
        public DateTime? DateToUtc { get; set; }
        public string? SortBy { get; set; }
        public string? SortDirection { get; set; }
        public int PageIndex { get; set; } = 0;
        public int PageSize { get; set; } = 20;
    }

    public class QueryHandler(AppDbContext context)
        : IRequestHandler<Query, Result<PaginatedPatientHealthMetricsDto>>
    {
        private readonly AppDbContext _context = context;

        public async Task<Result<PaginatedPatientHealthMetricsDto>> Handle(
            Query request,
            CancellationToken cancellationToken)
        {
            var doctorProfile = await _context.DoctorProfiles
                .AsNoTracking()
                .Where(x => x.UserId == request.CurrentUserId)
                .FirstOrDefaultAsync(cancellationToken);

            if (doctorProfile == null)
            {
                return Result<PaginatedPatientHealthMetricsDto>.Failure(
                    ApiErrorCode.NotFound,
                    "Doctor profile not found.");
            }

            // Resolve the doctor's care-assignment windows. A metric is only
            // visible to this doctor if it was measured while a care
            // assignment covering that patient/hospital was in effect —
            // never the patient's full history.
            var assignmentQuery = _context.CareAssignments
                .AsNoTracking()
                .Where(x => x.DoctorProfileId == doctorProfile.Id);

            if (request.ActiveOnly)
                assignmentQuery = assignmentQuery.Where(x => x.Status == CareAssignmentStatus.Active);

            if (request.HospitalId.HasValue)
                assignmentQuery = assignmentQuery.Where(x => x.HospitalId == request.HospitalId.Value);

            if (request.PatientProfileId.HasValue)
                assignmentQuery = assignmentQuery.Where(x => x.PatientProfileId == request.PatientProfileId.Value);

            var windows = await assignmentQuery
                .Select(a => new CareAssignmentWindow(
                    a.PatientProfileId, a.HospitalId, a.AssignedAt, a.EndedAt))
                .ToListAsync(cancellationToken);

            if (windows.Count == 0)
            {
                return Result<PaginatedPatientHealthMetricsDto>.Success(
                    new PaginatedPatientHealthMetricsDto
                    {
                        Items = [],
                        TotalCount = 0,
                        PageIndex = request.PageIndex,
                        PageSize = request.PageSize,
                        HasNextPage = false,
                        HasPreviousPage = false
                    });
            }

            // Flat "in window A OR in window B OR ..." predicate instead of
            // a correlated EXISTS subquery against the assignments table —
            // the window list is small (this doctor's own assignments), so
            // this is cheaper for the much larger metrics table to evaluate.
            var windowPredicate =
                CareAssignmentWindowPredicateBuilder.Build<PatientHealthMetric>(windows);

            var metricsQuery = _context.PatientHealthMetrics
                .AsNoTracking()
                .Where(windowPredicate);

            if (request.DateFromUtc.HasValue)
            {
                var from = DateTime.SpecifyKind(request.DateFromUtc.Value, DateTimeKind.Utc);
                metricsQuery = metricsQuery.Where(x => x.MeasuredAtUtc >= from);
            }

            if (request.DateToUtc.HasValue)
            {
                var to = DateTime.SpecifyKind(request.DateToUtc.Value, DateTimeKind.Utc);
                metricsQuery = metricsQuery.Where(x => x.MeasuredAtUtc <= to);
            }

            var totalCount = await metricsQuery.CountAsync(cancellationToken);

            var descending = string.Equals(
                request.SortDirection, "desc", StringComparison.OrdinalIgnoreCase);

            metricsQuery = request.SortBy?.ToLower() switch
            {
                "heartrate" => descending
                    ? metricsQuery.OrderByDescending(x => x.HeartRateBpm)
                    : metricsQuery.OrderBy(x => x.HeartRateBpm),
                "temperature" => descending
                    ? metricsQuery.OrderByDescending(x => x.BodyTemperatureCelsius)
                    : metricsQuery.OrderBy(x => x.BodyTemperatureCelsius),
                _ => metricsQuery.OrderByDescending(x => x.MeasuredAtUtc)
            };

            var pageIndex = Math.Max(0, request.PageIndex);
            var pageSize = Math.Clamp(request.PageSize, 1, 100);

            var items = await metricsQuery
                .Include(x => x.MedicalDevice)
                .Include(x => x.PatientProfile).ThenInclude(p => p.User)
                .Skip(pageIndex * pageSize)
                .Take(pageSize)
                .Select(x => new PatientHealthMetricDto
                {
                    Id = x.Id,
                    MedicalDeviceId = x.MedicalDeviceId,
                    DeviceName = x.MedicalDevice.Name ?? x.MedicalDevice.DeviceIdentifier,
                    MeasuredAtUtc = x.MeasuredAtUtc,
                    HeartRateBpm = x.HeartRateBpm,
                    BodyTemperatureCelsius = x.BodyTemperatureCelsius,
                    PatientProfileId = x.PatientProfileId,
                    PatientFullName = (x.PatientProfile.User.FirstName + " " + x.PatientProfile.User.LastName).Trim()
                })
                .ToListAsync(cancellationToken);

            return Result<PaginatedPatientHealthMetricsDto>.Success(new PaginatedPatientHealthMetricsDto
            {
                Items = items,
                TotalCount = totalCount,
                PageIndex = pageIndex,
                PageSize = pageSize,
                HasNextPage = (pageIndex + 1) * pageSize < totalCount,
                HasPreviousPage = pageIndex > 0
            });
        }
    }
}
