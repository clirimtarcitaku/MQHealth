using MediatR;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using MQHealth.Server.Application.Extensions;
using MQHealth.Server.Features.Profile.Commands;
using MQHealth.Server.Features.Profile.Queries;

namespace MQHealth.Server.Api.Controllers;

/// <summary>
/// The signed-in user's own account details. Password changes go through
/// <see cref="AuthController"/> because they issue a new token pair.
/// </summary>
[ApiController]
[Route("api/profile")]
[Authorize]
public class ProfileController(IMediator mediator) : ApiControllerBase
{
    private readonly IMediator _mediator = mediator;

    [HttpGet("me")]
    public async Task<IActionResult> GetProfile()
    {
        var result =
            await _mediator.Send(new GetProfile.Query
            {
                UserId = CurrentUserId
            });

        return this.ToActionResult(result);
    }

    [HttpPut("me")]
    // The 2 MB image limit plus multipart overhead and the other form fields.
    [RequestSizeLimit(3 * 1024 * 1024)]
    public async Task<IActionResult> UpdateProfile(
        [FromForm] UpdateProfile.Command command)
    {
        command.UserId = CurrentUserId;

        var result =
            await _mediator.Send(command);

        return this.ToActionResult(result);
    }
}
