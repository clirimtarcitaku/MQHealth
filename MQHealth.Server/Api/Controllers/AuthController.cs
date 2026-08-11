using MediatR;
using Microsoft.AspNetCore.Mvc;
using MQHealth.Server.Features.Auth.Commands;

namespace MQHealth.Server.Api.Controllers;

[ApiController]
[Route("api/[controller]")]
public class AuthController(IMediator mediator)
    : ControllerBase
{
    private readonly IMediator _mediator = mediator;

    [HttpPost("check-email")]
    public async Task<IActionResult> CheckEmail(
        [FromBody] CheckEmail.Command command)
    {
        var result =
            await _mediator.Send(command);

        return Ok(result);
    }

    [HttpPost("activate")]
    public async Task<IActionResult> Activate(
        [FromBody] Activate.Command command)
    {
        var result =
            await _mediator.Send(command);

        return Ok(result);
    }

    [HttpPost("login")]
    public async Task<IActionResult> Login(
        [FromBody] Login.Command command)
    {
        var result =
            await _mediator.Send(command);

        return Ok(result);
    }
}