using MQHealth.Server.Application.Extensions;
using System.Security.Claims;
using MediatR;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using MQHealth.Server.Application.Common;
using MQHealth.Server.Application.DTOs;
using MQHealth.Server.Domain.Enums;
using MQHealth.Server.Features.Patient.Queries;

namespace MQHealth.Server.Api.Controllers;

/// <summary>
/// Controller for patient-specific endpoints (metrics, KPIs, devices)
/// Only accessible by patients viewing their own data
/// </summary>
[ApiController]
[Route("api/patients")]
[Authorize(Roles = nameof(UserRole.Patient))]
public class PatientDashboardController(IMediator mediator) : ApiControllerBase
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
        var currentUserId = CurrentUserId;

        var result = await _mediator.Send(new GetPatientMetrics.Query
        {
            CurrentUserId = currentUserId,
            DeviceId = deviceId,
            DateFromUtc = dateFromUtc,
            DateToUtc = dateToUtc,
            SortBy = sortBy,
            SortDirection = sortDirection,
            PageIndex = pageIndex,
            PageSize = pageSize
        });

        return this.ToActionResult(result);
    }

    /// <summary>
    /// Get KPIs for the current patient (last readings and averages over a date range)
    /// </summary>
    [HttpGet("me/kpis")]
    public async Task<IActionResult> GetMyKpis(
        [FromQuery] DateTime dateFromUtc,
        [FromQuery] DateTime dateToUtc)
    {
        var currentUserId = CurrentUserId;

        if (dateFromUtc == default || dateToUtc == default)
        {
            return this.ToActionResult(
                Result<PatientKpisDto>.Failure(
                    ApiErrorCode.BadRequest,
                    "Date range (dateFromUtc, dateToUtc) is required."));
        }

        var result = await _mediator.Send(new GetPatientKpis.Query
        {
            CurrentUserId = currentUserId,
            DateFromUtc = dateFromUtc,
            DateToUtc = dateToUtc
        });

        return this.ToActionResult(result);
    }

    /// <summary>
    /// Get all devices assigned to the current patient
    /// </summary>
    [HttpGet("me/devices")]
    public async Task<IActionResult> GetMyDevices()
    {
        var currentUserId = CurrentUserId;

        var result = await _mediator.Send(new GetPatientDevices.Query
        {
            CurrentUserId = currentUserId
        });

        return this.ToActionResult(result);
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
        var currentUserId = CurrentUserId;

        var result = await _mediator.Send(new GetPatientDeviceMetrics.Query
        {
            CurrentUserId = currentUserId,
            DeviceId = deviceId,
            DateFromUtc = dateFromUtc,
            DateToUtc = dateToUtc,
            SortBy = sortBy,
            SortDirection = sortDirection,
            PageIndex = pageIndex,
            PageSize = pageSize
        });

        return this.ToActionResult(result);
    }

}
