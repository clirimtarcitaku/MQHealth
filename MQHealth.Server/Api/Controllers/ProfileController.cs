using System.Security.Claims;
using MediatR;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using MQHealth.Server.Features.Profile.Commands;
using MQHealth.Server.Features.Profile.Queries;

namespace MQHealth.Server.Api.Controllers;

[ApiController]
[Route("api/[controller]")]
[Authorize]
public class ProfileController(
    IMediator mediator,
    IWebHostEnvironment environment)
    : ControllerBase
{
    private readonly IMediator _mediator = mediator;
    private readonly IWebHostEnvironment _environment = environment;

    [HttpGet("{userId:guid}")]
    public async Task<IActionResult> GetProfile(
        [FromRoute] Guid userId)
    {
        var currentUserId = GetCurrentUserId();

        if (currentUserId == null)
        {
            return Unauthorized();
        }

        var result =
            await _mediator.Send(new GetProfile.Query
            {
                RequestedUserId = userId,
                CurrentUserId = currentUserId.Value
            });

        return ToActionResult(result);
    }

    [HttpPut("{userId:guid}")]
    public async Task<IActionResult> UpdateProfile(
        [FromRoute] Guid userId,
        [FromBody] UpdateProfile.Command command)
    {
        var currentUserId = GetCurrentUserId();

        if (currentUserId == null)
        {
            return Unauthorized();
        }

        command.RequestedUserId = userId;
        command.CurrentUserId = currentUserId.Value;

        var result =
            await _mediator.Send(command);

        return ToActionResult(result);
    }

    [HttpPost("{userId:guid}/profile-picture")]
    [RequestSizeLimit(2 * 1024 * 1024)]
    public async Task<IActionResult> UploadProfilePicture(
        [FromRoute] Guid userId,
        [FromForm] IFormFile? file)
    {
        var currentUserId = GetCurrentUserId();

        if (currentUserId == null)
        {
            return Unauthorized();
        }

        if (file == null)
        {
            return BadRequest(new
            {
                success = false,
                message = "No file uploaded."
            });
        }

        var webRootPath =
            _environment.WebRootPath ??
            Path.Combine(
                Directory.GetCurrentDirectory(),
                "wwwroot");

        var result =
            await _mediator.Send(new UploadProfilePicture.Command
            {
                RequestedUserId = userId,
                CurrentUserId = currentUserId.Value,
                File = file,
                WebRootPath = webRootPath
            });

        return ToActionResult(result);
    }

    private IActionResult ToActionResult(
        MQHealth.Server.Application.Responses.ProfileResponse result)
    {
        if (result.Success)
        {
            return Ok(result);
        }

        if (result.Message.Contains(
                "not allowed",
                StringComparison.OrdinalIgnoreCase))
        {
            return Forbid();
        }

        if (result.Message.Contains(
                "not found",
                StringComparison.OrdinalIgnoreCase))
        {
            return NotFound(result);
        }

        return BadRequest(result);
    }

    private Guid? GetCurrentUserId()
    {
        var userId =
            User.FindFirstValue(ClaimTypes.NameIdentifier);

        if (string.IsNullOrWhiteSpace(userId))
        {
            return null;
        }

        if (!Guid.TryParse(userId, out var parsedUserId))
        {
            return null;
        }

        return parsedUserId;
    }
}