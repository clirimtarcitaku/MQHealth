using MediatR;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using MQHealth.Server.Features.Users.Commands;
using MQHealth.Server.Features.Users.Queries;

namespace MQHealth.Server.Api.Controllers;

[ApiController]
[Route("api/[controller]")]
[Authorize(Roles = "Admin")]
public class UserController(IMediator mediator) : ControllerBase
{
    private readonly IMediator _mediator = mediator;

    [HttpGet]
    public async Task<IActionResult> GetAllUsers(
        [FromQuery] DateTime? from,
        [FromQuery] DateTime? to,
        [FromQuery] int pageIndex = 0,
        [FromQuery] int pageSize = 10)
    {
        var result =
            await _mediator.Send(new GetAllUsers.Query
            {
                From = from,
                To = to,
                PageIndex = pageIndex,
                PageSize = pageSize
            });

        return Ok(result);
    }

    [HttpGet("pending")]
    public async Task<IActionResult> GetPendingUsers(
        [FromQuery] DateTime? from,
        [FromQuery] DateTime? to,
        [FromQuery] int pageIndex = 0,
        [FromQuery] int pageSize = 10)
    {
        var result =
            await _mediator.Send(new GetPendingUsers.Query
            {
                From = from,
                To = to,
                PageIndex = pageIndex,
                PageSize = pageSize
            });

        return Ok(result);
    }

    [HttpDelete("{id:guid}")]
    public async Task<IActionResult> DeleteUser([FromRoute] Guid id)
    {
        var result =
            await _mediator.Send(new DeleteUser.Command
            {
                Id = id
            });

        if (!result.Success)
        {
            return BadRequest(result);
        }

        return Ok(result);
    }
}