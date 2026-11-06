using System.Security.Claims;
using MediatR;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using MQHealth.Server.Application.Extensions;
using MQHealth.Server.Domain.Enums;
using MQHealth.Server.Features.Doctor.Commands;
using MQHealth.Server.Features.Doctor.Queries;

namespace MQHealth.Server.Api.Controllers;

[ApiController]
[Authorize(Roles = nameof(UserRole.Doctor))]
[Route("api/doctor")]
public class DoctorController(IMediator mediator) : ApiControllerBase
{
    private readonly IMediator _mediator = mediator;

    [HttpGet("profile/me")]
    public async Task<IActionResult> GetMyProfile()
    {
        var userId = CurrentUserId;

        var result =
            await _mediator.Send(new GetMyDoctorProfile.Query { UserId = userId });

        return this.ToActionResult(result);
    }

    [HttpPut("profile/me")]
    public async Task<IActionResult> CompleteMyProfile(
        CompleteDoctorProfile.Command command)
    {
        var userId = CurrentUserId;

        command.UserId = userId;

        var result =
            await _mediator.Send(command);

        return this.ToActionResult(result);
    }
}