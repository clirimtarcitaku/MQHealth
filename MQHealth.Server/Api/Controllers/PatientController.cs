using System.Security.Claims;
using MediatR;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using MQHealth.Server.Application.Extensions;
using MQHealth.Server.Domain.Enums;
using MQHealth.Server.Features.Patient.Commands;
using MQHealth.Server.Features.Patient.Queries;

namespace MQHealth.Server.Api.Controllers;

[ApiController]
[Authorize(Roles = nameof(UserRole.Patient))]
[Route("api/patient")]
public class PatientController(IMediator mediator) : ApiControllerBase
{
    private readonly IMediator _mediator = mediator;

    [HttpGet("profile/me")]
    public async Task<IActionResult> GetMyProfile()
    {
        var userId = CurrentUserId;

        var result =
            await _mediator.Send(new GetMyPatientProfile.Query { UserId = userId });

        return this.ToActionResult(result);
    }

    [HttpPut("profile/me")]
    public async Task<IActionResult> CompleteMyProfile(
        CompletePatientProfile.Command command)
    {
        var userId = CurrentUserId;

        command.UserId = userId;

        var result =
            await _mediator.Send(command);

        return this.ToActionResult(result);
    }
}