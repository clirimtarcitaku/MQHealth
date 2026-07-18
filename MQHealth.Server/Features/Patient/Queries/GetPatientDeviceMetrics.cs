using FluentValidation;
using MediatR;
using Microsoft.EntityFrameworkCore;
using MQHealth.Server.Application.Common;
using MQHealth.Server.Application.DTOs;
using MQHealth.Server.Infrastructure.Persistance;

namespace MQHealth.Server.Features.Patient.Queries;

/// <summary>
/// Query to get all metrics for a specific device assigned to the current patient
/// </summary>
public class GetPatientDeviceMetrics
{
    public class Query : IRequest<Result<PaginatedPatientHealthMetricsDto>>
    {
        /// <summary>
        /// The current user ID from JWT token (must own a PatientProfile)
        /// </summary>
        public Guid CurrentUserId { get; set; }

        /// <summary>
        /// The device ID to get metrics for (must belong to the patient)
        /// </summary>
        public Guid DeviceId { get; set; }

        /// <summary>
        /// Optional: filter by date from (inclusive)
        /// </summary>
        public DateTime? DateFromUtc { get; set; }

        /// <summary>
        /// Optional: filter by date to (inclusive)
        /// </summary>
        public DateTime? DateToUtc { get; set; }

        /// <summary>
        /// Which field to sort by: measuredat, heartrate, temperature
        /// </summary>
        public string? SortBy { get; set; }

        /// <summary>
        /// Sort direction: asc or desc
        /// </summary>
        public string? SortDirection { get; set; }

        /// <summary>
        /// Page index (0-based)
        /// </summary>
        public int PageIndex { get; set; } = 0;

        /// <summary>
        /// Page size (default 20, max 100)
        /// </summary>
        public int PageSize { get; set; } = 20;
    }

    public class QueryValidator : AbstractValidator<Query>
    {
        public QueryValidator()
        {
            RuleFor(x => x.CurrentUserId)
                .NotEmpty()
                .WithMessage("Current user id is required.");

            RuleFor(x => x.DeviceId)
                .NotEmpty()
                .WithMessage("Device id is required.");

            RuleFor(x => x.PageSize)
                .InclusiveBetween(1, 100)
                .WithMessage("Page size must be between 1 and 100.");
        }
    }

    public class QueryHandler(AppDbContext context)
        : IRequestHandler<Query, Result<PaginatedPatientHealthMetricsDto>>
    {
        private readonly AppDbContext _context = context;

        public async Task<Result<PaginatedPatientHealthMetricsDto>> Handle(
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
                return Result<PaginatedPatientHealthMetricsDto>.Failure(
                    ApiErrorCode.NotFound,
                    "Patient profile not found.");
            }

            // Verify the device belongs to the patient
            var deviceExists = await _context.MedicalDevices
                .AsNoTracking()
                .AnyAsync(x => x.Id == request.DeviceId && x.PatientProfileId == patientProfile.Id,
                    cancellationToken);

            if (!deviceExists)
            {
                return Result<PaginatedPatientHealthMetricsDto>.Failure(
                    ApiErrorCode.NotFound,
                    "Device not found or does not belong to this patient.");
            }

            // Build query for metrics for this specific device
            var metricsQuery = _context.PatientHealthMetrics
                .AsNoTracking()
                .Where(x => x.PatientProfileId == patientProfile.Id && x.MedicalDeviceId == request.DeviceId);

            // Apply date range filters
            if (request.DateFromUtc.HasValue)
            {
                var dateFromUtc = DateTime.SpecifyKind(request.DateFromUtc.Value, DateTimeKind.Utc);
                metricsQuery = metricsQuery.Where(x => x.MeasuredAtUtc >= dateFromUtc);
            }

            if (request.DateToUtc.HasValue)
            {
                var dateToUtc = DateTime.SpecifyKind(request.DateToUtc.Value, DateTimeKind.Utc);
                metricsQuery = metricsQuery.Where(x => x.MeasuredAtUtc <= dateToUtc);
            }

            // Get total count before sorting and pagination
            var totalCount = await metricsQuery.CountAsync(cancellationToken);

            // Apply sorting
            var descending = string.Equals(
                request.SortDirection,
                "desc",
                StringComparison.OrdinalIgnoreCase);

            metricsQuery = request.SortBy?.ToLower() switch
            {
                "heartrate" => descending
                    ? metricsQuery.OrderByDescending(x => x.HeartRateBpm)
                    : metricsQuery.OrderBy(x => x.HeartRateBpm),
                "temperature" => descending
                    ? metricsQuery.OrderByDescending(x => x.BodyTemperatureCelsius)
                    : metricsQuery.OrderBy(x => x.BodyTemperatureCelsius),
                "measuredat" => descending
                    ? metricsQuery.OrderByDescending(x => x.MeasuredAtUtc)
                    : metricsQuery.OrderBy(x => x.MeasuredAtUtc),
                _ => metricsQuery.OrderByDescending(x => x.MeasuredAtUtc)
            };

            // Apply pagination
            var pageIndex = request.PageIndex < 0 ? 0 : request.PageIndex;
            var pageSize = request.PageSize <= 0 ? 20 : Math.Min(request.PageSize, 100);

            var metrics = await metricsQuery
                .Include(x => x.MedicalDevice)
                .Skip(pageIndex * pageSize)
                .Take(pageSize)
                .Select(x => new PatientHealthMetricDto
                {
                    Id = x.Id,
                    MedicalDeviceId = x.MedicalDeviceId,
                    DeviceName = x.MedicalDevice.Name ?? x.MedicalDevice.DeviceIdentifier,
                    MeasuredAtUtc = x.MeasuredAtUtc,
                    HeartRateBpm = x.HeartRateBpm,
                    BodyTemperatureCelsius = x.BodyTemperatureCelsius
                })
                .ToListAsync(cancellationToken);

            var hasNextPage = (pageIndex + 1) * pageSize < totalCount;
            var hasPreviousPage = pageIndex > 0;

            var result = new PaginatedPatientHealthMetricsDto
            {
                Items = metrics,
                TotalCount = totalCount,
                PageIndex = pageIndex,
                PageSize = pageSize,
                HasNextPage = hasNextPage,
                HasPreviousPage = hasPreviousPage
            };

            return Result<PaginatedPatientHealthMetricsDto>.Success(result);
        }
    }
}
