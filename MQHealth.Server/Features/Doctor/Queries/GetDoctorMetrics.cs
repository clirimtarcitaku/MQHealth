using MediatR;
using Microsoft.EntityFrameworkCore;
using MQHealth.Server.Application.Common;
using MQHealth.Server.Application.DTOs;
using MQHealth.Server.Domain.Entities;
using MQHealth.Server.Infrastructure.Persistance;

namespace MQHealth.Server.Features.Doctor.Queries;

/// <summary>
/// Returns paginated health metrics captured during one specific care
/// assignment between the requesting doctor and a patient.
/// </summary>
public class GetDoctorMetrics
{
    public class Query : IRequest<Result<PaginatedPatientHealthMetricsDto>>
    {
        public Guid CurrentUserId { get; set; }
        public Guid CareAssignmentId { get; set; }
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

            var assignment = await _context.CareAssignments
                .AsNoTracking()
                .Where(x =>
                    x.Id == request.CareAssignmentId &&
                    x.DoctorProfileId == doctorProfile.Id)
                .Select(x => new CareAssignmentWindow(x.PatientProfileId, x.HospitalId, x.AssignedAt, x.EndedAt))
                .FirstOrDefaultAsync(cancellationToken);

            if (assignment == default)
            {
                return Result<PaginatedPatientHealthMetricsDto>.Failure(
                    ApiErrorCode.NotFound,
                    "Care assignment not found.");
            }

            // A metric is only visible for this assignment if it was
            // measured while the assignment was in effect — never the
            // patient's full history.
            var windowPredicate =
                CareAssignmentWindowPredicateBuilder.Build<PatientHealthMetric>([assignment]);

            var metricsQuery = _context.PatientHealthMetrics
                .AsNoTracking()
                .Where(windowPredicate);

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
