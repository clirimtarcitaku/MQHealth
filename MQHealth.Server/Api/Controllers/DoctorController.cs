using System.Security.Claims;
using MediatR;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using MQHealth.Server.Application.Extensions;
using MQHealth.Server.Domain.Enums;
using MQHealth.Server.Features.Doctor.Commands;

namespace MQHealth.Server.Api.Controllers;

[ApiController]
[Authorize(Roles = nameof(UserRole.Doctor))]
[Route("api/doctor")]
public class DoctorController(IMediator mediator)
    : ControllerBase
{
    private readonly IMediator _mediator = mediator;

    [HttpPut("profile/me")]
    public async Task<IActionResult> CompleteMyProfile(
        CompleteDoctorProfile.Command command)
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