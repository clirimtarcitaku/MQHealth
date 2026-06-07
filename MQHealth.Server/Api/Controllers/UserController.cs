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
        [FromQuery] string? search,
        [FromQuery] string? role,
        [FromQuery] string? status,
        [FromQuery] string? sortBy = "createdAt",
        [FromQuery] string? sortDirection = "desc",
        [FromQuery] int pageIndex = 0,
        [FromQuery] int pageSize = 10)
    {
        var result =
            await _mediator.Send(new GetAllUsers.Query
            {
                From = from,
                To = to,
                Search = search,
                Role = role,
                Status = status,
                SortBy = sortBy,
                SortDirection = sortDirection,
                PageIndex = pageIndex,
                PageSize = pageSize
            });

        return Ok(result);
    }

    [HttpPost("{id:guid}/approval")]
    public async Task<IActionResult> ApproveOrRejectUser(
        [FromRoute] Guid id,
        [FromBody] UserApproval.Command command)
    {
        command.UserId = id;

        var result =
            await _mediator.Send(command);

        if (!result.Success)
        {
            return BadRequest(result);
        }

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