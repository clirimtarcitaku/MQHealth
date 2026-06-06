using MediatR;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using MQHealth.Server.Features.Auth.Commands.User.GetPendingUsers;

namespace MQHealth.Server.Api.Controllers;

[ApiController]
[Route("api/[controller]")]
public class UserController(IMediator mediator) : ControllerBase
{
    private readonly IMediator _mediator = mediator;
    [HttpGet]
    [Route("pending")]
    [Authorize(Roles = "Admin")]
    public async Task<IActionResult> GetPendingUsers([FromRoute] DateTime? from, [FromRoute] DateTime? to)
    {
        var result = await _mediator.Send(new GetPendingUsersCommand { CreationDateFrom = from, CreationDateTo = to });
        return Ok(result);
    }
}
