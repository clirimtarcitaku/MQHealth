using System.Security.Claims;
using MediatR;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using MQHealth.Server.Application.Common;
using MQHealth.Server.Application.DTOs;
using MQHealth.Server.Application.Extensions;
using MQHealth.Server.Domain.Enums;
using MQHealth.Server.Features.Doctor.Queries;

namespace MQHealth.Server.Api.Controllers;

[ApiController]
[Authorize(Roles = nameof(UserRole.Doctor))]
[Route("api/doctor/dashboard")]
public class DoctorDashboardController(IMediator mediator) : ControllerBase
{
    private readonly IMediator _mediator = mediator;

    /// <summary>
    /// Get the doctor's own care assignments (their full patient roster).
    /// activeOnly=true → current patients tab; false → all patients tab.
    /// </summary>
    [HttpGet("care-assignments")]
    public async Task<IActionResult> GetCareAssignments(
        [FromQuery] bool activeOnly = true)
    {
        var userId = GetCurrentUserId();
        if (userId == null) return Ok(Result<List<CareAssignmentDto>>.Failure(ApiErrorCode.Unauthorized, "Unauthorized."));

        var result = await _mediator.Send(new GetDoctorCareAssignments.Query
        {
            CurrentUserId = userId.Value,
            ActiveOnly = activeOnly
        });

        return Ok(result);
    }

    /// <summary>
    /// Get KPIs for the data captured during one specific care assignment.
    /// </summary>
    [HttpGet("kpis")]
    public async Task<IActionResult> GetKpis(
        [FromQuery] Guid careAssignmentId)
    {
        var userId = GetCurrentUserId();
        if (userId == null) return Ok(Result<DoctorKpisDto>.Failure(ApiErrorCode.Unauthorized, "Unauthorized."));

        var result = await _mediator.Send(new GetDoctorKpis.Query
        {
            CurrentUserId = userId.Value,
            CareAssignmentId = careAssignmentId
        });

        return Ok(result);
    }

    /// <summary>
    /// Get paginated health metrics captured during one specific care assignment.
    /// </summary>
    [HttpGet("metrics")]
    public async Task<IActionResult> GetMetrics(
        [FromQuery] Guid careAssignmentId,
        [FromQuery] string? sortBy = null,
        [FromQuery] string? sortDirection = null,
        [FromQuery] int pageIndex = 0,
        [FromQuery] int pageSize = 20)
    {
        var userId = GetCurrentUserId();
        if (userId == null) return Ok(Result<PaginatedPatientHealthMetricsDto>.Failure(ApiErrorCode.Unauthorized, "Unauthorized."));

        var result = await _mediator.Send(new GetDoctorMetrics.Query
        {
            CurrentUserId = userId.Value,
            CareAssignmentId = careAssignmentId,
            SortBy = sortBy,
            SortDirection = sortDirection,
            PageIndex = pageIndex,
            PageSize = pageSize
        });

        return Ok(result);
    }

    private Guid? GetCurrentUserId()
    {
        var claim = User.FindFirstValue(ClaimTypes.NameIdentifier);
        return Guid.TryParse(claim, out var id) ? id : null;
    }
}
