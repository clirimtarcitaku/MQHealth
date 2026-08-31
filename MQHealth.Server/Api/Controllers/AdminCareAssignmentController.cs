using MediatR;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using MQHealth.Server.Domain.Enums;
using MQHealth.Server.Features.Admin.CareAssignment.Commands;
using MQHealth.Server.Features.Admin.CareAssignment.Queries;
using System.Security.Claims;

namespace MQHealth.Server.Api.Controllers;

[ApiController]
[Route("api/admin/care-assignments")]
[Authorize(Roles = nameof(UserRole.Admin))]
public class AdminCareAssignmentController(IMediator mediator) : ControllerBase
{
    private readonly IMediator _mediator = mediator;

    [HttpGet]
    public async Task<IActionResult> GetCareAssignments(
        [FromQuery] Guid? doctorProfileId,
        [FromQuery] Guid? patientProfileId,
        [FromQuery] Guid? hospitalId,
        [FromQuery] CareAssignmentStatus? status,
        [FromQuery] string? search,
        [FromQuery] string? sortBy = null,
        [FromQuery] string? sortDirection = null,
        [FromQuery] int pageIndex = 0,
        [FromQuery] int pageSize = 20)
    {
        var result = await _mediator.Send(new GetCareAssignments.Query
        {
            DoctorProfileId = doctorProfileId,
            PatientProfileId = patientProfileId,
            HospitalId = hospitalId,
            Status = status,
            Search = search,
            SortBy = sortBy,
            SortDirection = sortDirection,
            PageIndex = pageIndex,
            PageSize = pageSize
        });

        return Ok(result);
    }

    [HttpGet("doctors")]
    public async Task<IActionResult> GetDoctors([FromQuery] Guid hospitalId, [FromQuery] string? search)
    {
        var result = await _mediator.Send(new GetHospitalAssignableDoctorsQuery { HospitalId = hospitalId, Search = search });
        return Ok(result);
    }

    [HttpGet("patients")]
    public async Task<IActionResult> GetPatients([FromQuery] Guid hospitalId, [FromQuery] string? search)
    {
        var result = await _mediator.Send(new GetHospitalAssignablePatientsQuery { HospitalId = hospitalId, Search = search });
        return Ok(result);
    }

    [HttpPost]
    public async Task<IActionResult> CreateAssignment(
        [FromBody] CreateCareAssignment.Command command)
    {
        var userIdClaim = User.FindFirstValue(ClaimTypes.NameIdentifier);
        if (Guid.TryParse(userIdClaim, out var adminUserId))
        {
            command.AssignedByUserId = adminUserId;
        }

        var result = await _mediator.Send(command);
        return Ok(result);
    }

    [HttpPatch("{id:guid}/end")]
    public async Task<IActionResult> EndAssignment([FromRoute] Guid id)
    {
        var result = await _mediator.Send(new EndCareAssignment.Command { Id = id });
        return Ok(result);
    }
}
