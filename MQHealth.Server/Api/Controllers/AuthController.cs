using MediatR;
using Microsoft.AspNetCore.Mvc;
using MQHealth.Server.Features.Auth.Commands.User.Login;
using MQHealth.Server.Features.Auth.Commands.User.Register;

namespace MQHealth.Server.Api.Controllers;

[ApiController]
[Route("api/[controller]")]
public class AuthController(IMediator mediator)
    : ControllerBase
{
    private readonly IMediator _mediator = mediator;

    [HttpPost("register")]
    public async Task<IActionResult> Register(
        RegisterCommand command)
    {
        var result = await _mediator.Send(command);

        if (!result.Success)
        {
            return BadRequest(result);
        }

        return Ok(result);
    }

    [HttpPost("login")]
    public async Task<IActionResult> Login(
        LoginCommand command)
    {
        var result = await _mediator.Send(command);

        if (!result.Success)
        {
            return Unauthorized(result);
        }

        return Ok(result);
    }
}
