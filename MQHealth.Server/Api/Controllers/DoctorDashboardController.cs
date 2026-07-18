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
    /// Get patients assigned to the doctor (for filter dropdowns).
    /// activeOnly=true → current patients tab; false → all patients tab.
    /// </summary>
    [HttpGet("patients")]
    public async Task<IActionResult> GetPatients(
        [FromQuery] bool activeOnly = true,
        [FromQuery] Guid? hospitalId = null)
    {
        var userId = GetCurrentUserId();
        if (userId == null) return Ok(Result<List<DoctorPatientDto>>.Failure(ApiErrorCode.Unauthorized, "Unauthorized."));

        var result = await _mediator.Send(new GetDoctorPatients.Query
        {
            CurrentUserId = userId.Value,
            ActiveOnly = activeOnly,
            HospitalId = hospitalId
        });

        return Ok(result);
    }

    /// <summary>
    /// Get aggregate KPIs for the doctor's assigned patients.
    /// </summary>
    [HttpGet("kpis")]
    public async Task<IActionResult> GetKpis(
        [FromQuery] bool activeOnly,
        [FromQuery] DateTime dateFromUtc,
        [FromQuery] DateTime dateToUtc,
        [FromQuery] Guid? patientProfileId = null,
        [FromQuery] Guid? hospitalId = null)
    {
        var userId = GetCurrentUserId();
        if (userId == null) return Ok(Result<DoctorKpisDto>.Failure(ApiErrorCode.Unauthorized, "Unauthorized."));

        if (dateFromUtc == default || dateToUtc == default)
            return Ok(Result<DoctorKpisDto>.Failure(ApiErrorCode.BadRequest, "Date range is required."));

        var result = await _mediator.Send(new GetDoctorKpis.Query
        {
            CurrentUserId = userId.Value,
            ActiveOnly = activeOnly,
            PatientProfileId = patientProfileId,
            HospitalId = hospitalId,
            DateFromUtc = dateFromUtc,
            DateToUtc = dateToUtc
        });

        return Ok(result);
    }

    /// <summary>
    /// Get paginated health metrics for the doctor's assigned patients.
    /// </summary>
    [HttpGet("metrics")]
    public async Task<IActionResult> GetMetrics(
        [FromQuery] bool activeOnly,
        [FromQuery] Guid? patientProfileId = null,
        [FromQuery] Guid? hospitalId = null,
        [FromQuery] DateTime? dateFromUtc = null,
        [FromQuery] DateTime? dateToUtc = null,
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
            ActiveOnly = activeOnly,
            PatientProfileId = patientProfileId,
            HospitalId = hospitalId,
            DateFromUtc = dateFromUtc,
            DateToUtc = dateToUtc,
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
