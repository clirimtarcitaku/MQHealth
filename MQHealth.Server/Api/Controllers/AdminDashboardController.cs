using MQHealth.Server.Application.Extensions;
using MediatR;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using MQHealth.Server.Domain.Enums;
using MQHealth.Server.Features.Admin.Dashboard.Queries;

namespace MQHealth.Server.Api.Controllers;

[ApiController]
[Route("api/admin/dashboard")]
[Authorize(Roles = nameof(UserRole.Admin))]
public class AdminDashboardController(IMediator mediator) : ControllerBase
{
    private readonly IMediator _mediator = mediator;

    [HttpGet("hospitals")]
    public async Task<IActionResult> GetHospitals(
        [FromQuery] string? search,
        [FromQuery] bool? isActive,
        [FromQuery] string? sortBy = null,
        [FromQuery] string? sortDirection = null,
        [FromQuery] int pageIndex = 0,
        [FromQuery] int pageSize = 20)
    {
        var result = await _mediator.Send(new GetAdminDashboardHospitals.Query
        {
            Search = search,
            IsActive = isActive,
            SortBy = sortBy,
            SortDirection = sortDirection,
            PageIndex = pageIndex,
            PageSize = pageSize
        });

        return this.ToActionResult(result);
    }

    [HttpGet("hospitals/summary")]
    public async Task<IActionResult> GetHospitalsSummary()
    {
        var result = await _mediator.Send(new GetAdminDashboardHospitalsSummary.Query());
        return this.ToActionResult(result);
    }

    [HttpGet("doctors")]
    public async Task<IActionResult> GetDoctors(
        [FromQuery] string? search,
        [FromQuery] Guid? hospitalId,
        [FromQuery] string? specialty,
        [FromQuery] string? sortBy = null,
        [FromQuery] string? sortDirection = null,
        [FromQuery] int pageIndex = 0,
        [FromQuery] int pageSize = 20)
    {
        var result = await _mediator.Send(new GetAdminDashboardDoctors.Query
        {
            Search = search,
            HospitalId = hospitalId,
            Specialty = specialty,
            SortBy = sortBy,
            SortDirection = sortDirection,
            PageIndex = pageIndex,
            PageSize = pageSize
        });

        return this.ToActionResult(result);
    }

    [HttpGet("doctors/summary")]
    public async Task<IActionResult> GetDoctorsSummary()
    {
        var result = await _mediator.Send(new GetAdminDashboardDoctorsSummary.Query());
        return this.ToActionResult(result);
    }

    [HttpGet("doctors/{doctorId:guid}")]
    public async Task<IActionResult> GetDoctorById([FromRoute] Guid doctorId)
    {
        var result = await _mediator.Send(new GetAdminDashboardDoctorById.Query
        {
            DoctorProfileId = doctorId
        });

        return this.ToActionResult(result);
    }

    [HttpGet("patients")]
    public async Task<IActionResult> GetPatients(
        [FromQuery] string? search,
        [FromQuery] Guid? hospitalId,
        [FromQuery] Gender? gender,
        [FromQuery] string? sortBy = null,
        [FromQuery] string? sortDirection = null,
        [FromQuery] int pageIndex = 0,
        [FromQuery] int pageSize = 20)
    {
        var result = await _mediator.Send(new GetAdminDashboardPatients.Query
        {
            Search = search,
            HospitalId = hospitalId,
            Gender = gender,
            SortBy = sortBy,
            SortDirection = sortDirection,
            PageIndex = pageIndex,
            PageSize = pageSize
        });

        return this.ToActionResult(result);
    }

    [HttpGet("patients/summary")]
    public async Task<IActionResult> GetPatientsSummary()
    {
        var result = await _mediator.Send(new GetAdminDashboardPatientsSummary.Query());
        return this.ToActionResult(result);
    }

    [HttpGet("patients/{patientId:guid}")]
    public async Task<IActionResult> GetPatientById([FromRoute] Guid patientId)
    {
        var result = await _mediator.Send(new GetAdminDashboardPatientById.Query
        {
            PatientProfileId = patientId
        });

        return this.ToActionResult(result);
    }
}
