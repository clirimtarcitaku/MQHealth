using MediatR;
using MQHealth.Server.Application.Common;
using MQHealth.Server.Application.DTOs;
using MQHealth.Server.Application.Extensions;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using MQHealth.Server.Domain.Enums;
using MQHealth.Server.Features.Hospitals.Commands;
using MQHealth.Server.Features.Hospitals.Queries;

namespace MQHealth.Server.Api.Controllers;

[ApiController]
[Route("api/hospitals")]
[Authorize(Roles = nameof(UserRole.Admin))]
public class HospitalController(IMediator mediator) : ControllerBase
{
    private readonly IMediator _mediator = mediator;

    [HttpGet]
    public async Task<IActionResult> GetHospitals(
        [FromQuery] GetHospitals.Query query)
    {
        var result = await _mediator.Send(query);
        return this.ToActionResult(result);
    }

    [HttpGet("{id:guid}")]
    public async Task<IActionResult> GetHospitalById(Guid id)
    {
        var result = await _mediator.Send(new GetHospitalById.Query
        {
            Id = id
        });

        return this.ToActionResult(result);
    }

    [HttpPost]
    public async Task<IActionResult> CreateHospital(
        [FromBody] CreateHospital.Command command)
    {
        var result = await _mediator.Send(command);
        return this.ToActionResult(result);
    }

    [HttpPut("{id:guid}")]
    public async Task<IActionResult> UpdateHospital(
        Guid id,
        [FromBody] UpdateHospital.Command command)
    {
        command.Id = id;

        var result = await _mediator.Send(command);
        return this.ToActionResult(result);
    }

    [HttpDelete("{id:guid}")]
    public async Task<IActionResult> DeleteHospital(Guid id)
    {
        var result = await _mediator.Send(new DeleteHospital.Command
        {
            Id = id
        });

        return this.ToActionResult(result);
    }

    [HttpGet("lookup")]
    public async Task<IActionResult> GetHospitalsLookup(
        [FromQuery] string? search,
        [FromQuery] int pageIndex = 0,
        [FromQuery] int pageSize = 20)
    {
        var result = await _mediator.Send(new GetHospitalsLookup.Query 
        { 
            Search = search,
            PageIndex = Math.Max(pageIndex, 0),
            PageSize = Math.Clamp(pageSize, 1, 100)
        });

        return this.ToActionResult(
            Result<HospitalLookupResponseDto>.Success(result));
    }
}