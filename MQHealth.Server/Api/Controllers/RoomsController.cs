using MediatR;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using MQHealth.Server.Application.Extensions;
using MQHealth.Server.Domain.Enums;
using MQHealth.Server.Features.Rooms.Commands;
using MQHealth.Server.Features.Rooms.Queries;

namespace MQHealth.Server.Api.Controllers;

[ApiController]
[Route("api/hospitals/{hospitalId:guid}/[controller]")]
[Authorize(Roles = nameof(UserRole.Admin))]
public class RoomsController(IMediator mediator) : ControllerBase
{
    private readonly IMediator _mediator = mediator;

    [HttpGet]
    public async Task<IActionResult> GetRooms(
        Guid hospitalId,
        [FromQuery] GetHospitalRooms.Query query)
    {
        query.HospitalId = hospitalId;

        var result = await _mediator.Send(query);
        return this.ToActionResult(result);
    }

    [HttpGet("{roomId:guid}")]
    public async Task<IActionResult> GetRoomById(
        Guid hospitalId,
        Guid roomId)
    {
        var result = await _mediator.Send(new GetHospitalRoomById.Query
        {
            HospitalId = hospitalId,
            RoomId = roomId
        });

        return this.ToActionResult(result);
    }

    [HttpPost]
    public async Task<IActionResult> CreateRoom(
        Guid hospitalId,
        [FromBody] CreateRoom.Command command)
    {
        command.HospitalId = hospitalId;

        var result = await _mediator.Send(command);
        return this.ToActionResult(result);
    }

    [HttpPut("{roomId:guid}")]
    public async Task<IActionResult> UpdateRoom(
        Guid hospitalId,
        Guid roomId,
        [FromBody] UpdateRoom.Command command)
    {
        command.HospitalId = hospitalId;
        command.RoomId = roomId;

        var result = await _mediator.Send(command);
        return this.ToActionResult(result);
    }

    [HttpDelete("{roomId:guid}")]
    public async Task<IActionResult> DeleteRoom(
        Guid hospitalId,
        Guid roomId)
    {
        var result = await _mediator.Send(new DeleteRoom.Command
        {
            HospitalId = hospitalId,
            RoomId = roomId
        });

        return this.ToActionResult(result);
    }
}