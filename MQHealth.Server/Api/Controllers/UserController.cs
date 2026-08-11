using MediatR;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using MQHealth.Server.Application.Extensions;
using MQHealth.Server.Domain.Enums;
using MQHealth.Server.Features.Users.Commands;
using MQHealth.Server.Features.Users.Queries;
using System.Security.Claims;

namespace MQHealth.Server.Api.Controllers;

[ApiController]
[Route("api/[controller]")]
[Authorize(Roles = nameof(UserRole.Admin))]
public class UserController(IMediator mediator) : ControllerBase
{
    private readonly IMediator _mediator = mediator;

    [HttpPost]
    public async Task<IActionResult> CreateUser(
        [FromBody] CreateUser.Command command)
    {
        var result =
            await _mediator.Send(command);

        return Ok(result);
    }

    [HttpGet]
    public async Task<IActionResult> GetAllUsers(
        [FromQuery] DateTime? from,
        [FromQuery] DateTime? to,
        [FromQuery] string? search,
        [FromQuery] UserRole[]? roles,
        [FromQuery] UserStatus[]? statuses,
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
                Roles = roles ?? [],
                Statuses = statuses ?? [],
                SortBy = sortBy,
                SortDirection = sortDirection,
                PageIndex = pageIndex,
                PageSize = pageSize
            });

        return Ok(result);
    }

    [HttpPatch("{id:guid}/status")]
    public async Task<IActionResult> UpdateUserStatus(
        [FromRoute] Guid id,
        [FromBody] UpdateUserStatus.Command command)
    {
        command.UserId = id;

        var adminUserIdClaim =
            User.FindFirstValue(ClaimTypes.NameIdentifier);

        if (Guid.TryParse(adminUserIdClaim, out var adminUserId))
        {
            command.ApprovedByUserId = adminUserId;
        }

        var result =
            await _mediator.Send(command);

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

        return Ok(result);
    }
}