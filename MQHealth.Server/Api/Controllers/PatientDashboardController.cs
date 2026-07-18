using System.Security.Claims;
using MediatR;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using MQHealth.Server.Application.Common;
using MQHealth.Server.Application.DTOs;
using MQHealth.Server.Features.Patient.Queries;

namespace MQHealth.Server.Api.Controllers;

/// <summary>
/// Controller for patient-specific endpoints (metrics, KPIs, devices)
/// Only accessible by patients viewing their own data
/// </summary>
[ApiController]
[Route("api/patients")]
[Authorize]
public class PatientDashboardController(IMediator mediator) : ControllerBase
{
    private readonly IMediator _mediator = mediator;

    /// <summary>
    /// Get paginated health metrics for the current patient
    /// </summary>
    [HttpGet("me/metrics")]
    public async Task<IActionResult> GetMyMetrics(
        [FromQuery] Guid? deviceId,
        [FromQuery] DateTime? dateFromUtc,
        [FromQuery] DateTime? dateToUtc,
        [FromQuery] string? sortBy,
        [FromQuery] string? sortDirection,
        [FromQuery] int pageIndex = 0,
        [FromQuery] int pageSize = 20)
    {
        var currentUserId = GetCurrentUserId();

        if (currentUserId == null)
        {
            return Ok(
                Result<PaginatedPatientHealthMetricsDto>.Failure(
                    ApiErrorCode.Unauthorized,
                    "Unauthorized."));
        }

        var result = await _mediator.Send(new GetPatientMetrics.Query
        {
            CurrentUserId = currentUserId.Value,
            DeviceId = deviceId,
            DateFromUtc = dateFromUtc,
            DateToUtc = dateToUtc,
            SortBy = sortBy,
            SortDirection = sortDirection,
            PageIndex = pageIndex,
            PageSize = pageSize
        });

        return Ok(result);
    }

    /// <summary>
    /// Get KPIs for the current patient (last readings and averages over a date range)
    /// </summary>
    [HttpGet("me/kpis")]
    public async Task<IActionResult> GetMyKpis(
        [FromQuery] DateTime dateFromUtc,
        [FromQuery] DateTime dateToUtc)
    {
        var currentUserId = GetCurrentUserId();

        if (currentUserId == null)
        {
            return Ok(
                Result<PatientKpisDto>.Failure(
                    ApiErrorCode.Unauthorized,
                    "Unauthorized."));
        }

        if (dateFromUtc == default || dateToUtc == default)
        {
            return Ok(
                Result<PatientKpisDto>.Failure(
                    ApiErrorCode.BadRequest,
                    "Date range (dateFromUtc, dateToUtc) is required."));
        }

        var result = await _mediator.Send(new GetPatientKpis.Query
        {
            CurrentUserId = currentUserId.Value,
            DateFromUtc = dateFromUtc,
            DateToUtc = dateToUtc
        });

        return Ok(result);
    }

    /// <summary>
    /// Get all devices assigned to the current patient
    /// </summary>
    [HttpGet("me/devices")]
    public async Task<IActionResult> GetMyDevices()
    {
        var currentUserId = GetCurrentUserId();

        if (currentUserId == null)
        {
            return Ok(
                Result<List<PatientDeviceDto>>.Failure(
                    ApiErrorCode.Unauthorized,
                    "Unauthorized."));
        }

        var result = await _mediator.Send(new GetPatientDevices.Query
        {
            CurrentUserId = currentUserId.Value
        });

        return Ok(result);
    }

    /// <summary>
    /// Get all metrics for a specific device assigned to the current patient
    /// </summary>
    [HttpGet("me/devices/{deviceId:guid}/metrics")]
    public async Task<IActionResult> GetMyDeviceMetrics(
        [FromRoute] Guid deviceId,
        [FromQuery] DateTime? dateFromUtc,
        [FromQuery] DateTime? dateToUtc,
        [FromQuery] string? sortBy,
        [FromQuery] string? sortDirection,
        [FromQuery] int pageIndex = 0,
        [FromQuery] int pageSize = 20)
    {
        var currentUserId = GetCurrentUserId();

        if (currentUserId == null)
        {
            return Ok(
                Result<PaginatedPatientHealthMetricsDto>.Failure(
                    ApiErrorCode.Unauthorized,
                    "Unauthorized."));
        }

        var result = await _mediator.Send(new GetPatientDeviceMetrics.Query
        {
            CurrentUserId = currentUserId.Value,
            DeviceId = deviceId,
            DateFromUtc = dateFromUtc,
            DateToUtc = dateToUtc,
            SortBy = sortBy,
            SortDirection = sortDirection,
            PageIndex = pageIndex,
            PageSize = pageSize
        });

        return Ok(result);
    }

    /// <summary>
    /// Extract the current user ID from JWT claims
    /// </summary>
    private Guid? GetCurrentUserId()
    {
        var userId = User.FindFirstValue(ClaimTypes.NameIdentifier);

        if (string.IsNullOrWhiteSpace(userId))
        {
            return null;
        }

        if (!Guid.TryParse(userId, out var parsedUserId))
        {
            return null;
        }

        return parsedUserId;
    }
}
