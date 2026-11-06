using FluentValidation;
using MediatR;
using Microsoft.EntityFrameworkCore;
using MQHealth.Server.Application.Common;
using MQHealth.Server.Application.DTOs;
using MQHealth.Server.Infrastructure.Persistance;

namespace MQHealth.Server.Features.Patient.Queries;

/// <summary>
/// Query to get KPIs for the current patient (last readings and averages)
/// </summary>
public class GetPatientKpis
{
    public class Query : IRequest<Result<PatientKpisDto>>
    {
        /// <summary>
        /// The current user ID from JWT token (must own a PatientProfile)
        /// </summary>
        public Guid CurrentUserId { get; set; }

        /// <summary>
        /// Date range from (inclusive)
        /// </summary>
        public DateTime DateFromUtc { get; set; }

        /// <summary>
        /// Date range to (inclusive)
        /// </summary>
        public DateTime DateToUtc { get; set; }
    }

    public class QueryValidator : AbstractValidator<Query>
    {
        public QueryValidator()
        {
            RuleFor(x => x.CurrentUserId)
                .NotEmpty()
                .WithMessage("Current user id is required.");

            RuleFor(x => x.DateFromUtc)
                .NotEmpty()
                .WithMessage("Date from is required.");

            RuleFor(x => x.DateToUtc)
                .NotEmpty()
                .WithMessage("Date to is required.");

            RuleFor(x => x)
                .Must(x => x.DateFromUtc <= x.DateToUtc)
                .WithMessage("Date from must be less than or equal to date to.");
        }
    }

    public class QueryHandler(AppDbContext context)
        : IRequestHandler<Query, Result<PatientKpisDto>>
    {
        private readonly AppDbContext _context = context;

        public async Task<Result<PatientKpisDto>> Handle(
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
                return Result<PatientKpisDto>.Failure(
                    ApiErrorCode.NotFound,
                    "Patient profile not found.");
            }

            // Get all metrics for the patient within the date range
            var dateFromUtc = DateTimeUtc.ToUtc(request.DateFromUtc);
            var dateToUtc = DateTimeUtc.ToUtc(request.DateToUtc);

            // Aggregate in the database instead of loading every reading.
            var rangeStats = await _context.PatientHealthMetrics
                .AsNoTracking()
                .Where(x => x.PatientProfileId == patientProfile.Id
                    && x.MeasuredAtUtc >= dateFromUtc
                    && x.MeasuredAtUtc <= dateToUtc)
                .GroupBy(_ => 1)
                .Select(g => new
                {
                    Count = g.Count(),
                    AverageHeartRate = g.Average(x => (double?)x.HeartRateBpm),
                    AverageTemperature = g.Average(x => x.BodyTemperatureCelsius)
                })
                .FirstOrDefaultAsync(cancellationToken);

            // Get the overall last readings (not restricted to date range)
            var lastHeartRateReading = await _context.PatientHealthMetrics
                .AsNoTracking()
                .Where(x => x.PatientProfileId == patientProfile.Id && x.HeartRateBpm.HasValue)
                .OrderByDescending(x => x.MeasuredAtUtc)
                .Select(x => new { x.HeartRateBpm, x.MeasuredAtUtc })
                .FirstOrDefaultAsync(cancellationToken);

            var lastTemperatureReading = await _context.PatientHealthMetrics
                .AsNoTracking()
                .Where(x => x.PatientProfileId == patientProfile.Id && x.BodyTemperatureCelsius.HasValue)
                .OrderByDescending(x => x.MeasuredAtUtc)
                .Select(x => new { x.BodyTemperatureCelsius, x.MeasuredAtUtc })
                .FirstOrDefaultAsync(cancellationToken);

            var kpis = new PatientKpisDto
            {
                LastHeartRateBpm = lastHeartRateReading?.HeartRateBpm,
                LastHeartRateReadingAt = lastHeartRateReading?.MeasuredAtUtc,
                LastBodyTemperatureCelsius = lastTemperatureReading?.BodyTemperatureCelsius,
                LastTemperatureReadingAt = lastTemperatureReading?.MeasuredAtUtc,
                AverageHeartRateBpm = rangeStats?.AverageHeartRate is { } averageHeartRate
                    ? (decimal)averageHeartRate
                    : null,
                AverageBodyTemperatureCelsius = rangeStats?.AverageTemperature,
                TotalReadingsCount = rangeStats?.Count ?? 0,
                DateRangeFrom = dateFromUtc,
                DateRangeTo = dateToUtc
            };

            return Result<PatientKpisDto>.Success(kpis);
        }
    }
}
