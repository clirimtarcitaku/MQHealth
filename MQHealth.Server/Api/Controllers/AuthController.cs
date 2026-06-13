using MediatR;
using Microsoft.AspNetCore.Mvc;
using MQHealth.Server.Application.Extensions;
using MQHealth.Server.Features.Auth.Commands;

namespace MQHealth.Server.Api.Controllers;

[ApiController]
[Route("api/[controller]")]
public class AuthController(IMediator mediator)
    : ControllerBase
{
    private readonly IMediator _mediator = mediator;

    [HttpPost("register")]
    public async Task<IActionResult> Register(
        Register.Command command)
    {
        var result =
            await _mediator.Send(command);

        return this.ToActionResult(result);
    }

    [HttpPost("login")]
    public async Task<IActionResult> Login(
        Login.Command command)
    {
        var result =
            await _mediator.Send(command);

        return this.ToActionResult(result);
    }
}