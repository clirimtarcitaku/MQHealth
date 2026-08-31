using System.Security.Claims;
using MediatR;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using MQHealth.Server.Application.Extensions;
using MQHealth.Server.Domain.Enums;
using MQHealth.Server.Features.Patient.Commands;

namespace MQHealth.Server.Api.Controllers;

[ApiController]
[Authorize(Roles = nameof(UserRole.Patient))]
[Route("api/patient")]
public class PatientController(IMediator mediator)
    : ControllerBase
{
    private readonly IMediator _mediator = mediator;

    [HttpPut("profile/me")]
    public async Task<IActionResult> CompleteMyProfile(
        CompletePatientProfile.Command command)
    {
        var userIdClaim =
            User.FindFirstValue(ClaimTypes.NameIdentifier);

        if (!Guid.TryParse(userIdClaim, out var userId))
        {
            return Unauthorized();
        }

        command.UserId = userId;

        var result =
            await _mediator.Send(command);

        return this.ToActionResult(result);
    }
}