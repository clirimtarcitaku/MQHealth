using System.Security.Claims;
using MediatR;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using MQHealth.Server.Application.Extensions;
using MQHealth.Server.Features.Onboarding.Queries;

namespace MQHealth.Server.Api.Controllers;

[ApiController]
[Authorize]
[Route("api/onboarding")]
public class OnboardingController(IMediator mediator)
    : ControllerBase
{
    private readonly IMediator _mediator = mediator;

    [HttpGet("status")]
    public async Task<IActionResult> GetStatus()
    {
        var userIdClaim =
            User.FindFirstValue(ClaimTypes.NameIdentifier);

        if (!Guid.TryParse(userIdClaim, out var userId))
        {
            return Unauthorized();
        }

        var result =
            await _mediator.Send(new GetOnboardingStatus.Query
            {
                UserId = userId
            });

        return this.ToActionResult(result);
    }
}