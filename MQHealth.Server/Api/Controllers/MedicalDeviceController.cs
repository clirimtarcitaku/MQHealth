using MQHealth.Server.Application.Extensions;
using MediatR;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using MQHealth.Server.Application.DTOs;
using MQHealth.Server.Domain.Enums;
using MQHealth.Server.Features.MedicalDevices.Commands;
using MQHealth.Server.Features.MedicalDevices.Queries;

namespace MQHealth.Server.Api.Controllers;

[ApiController]
[Route("api/hospitals/{hospitalId}/devices")]
[Authorize(Roles = nameof(UserRole.Admin))]
public class MedicalDeviceController(IMediator mediator) : ControllerBase
{
    private readonly IMediator _mediator = mediator;

    /// <summary>
    /// Get all devices for a hospital with pagination and filtering
    /// </summary>
    /// <remarks>
    /// Sort options: name, type, patient, status, updatedat, createdat (default: createdat)
    /// SortDirection: asc (default), desc
    /// DeviceTypes: Multiselect filter - pass multiple device type values (e.g., ?deviceTypes=SmartWatch&deviceTypes=Thermometer)
    /// </remarks>
    [HttpGet]
    public async Task<IActionResult> GetDevices(
        [FromRoute] Guid hospitalId,
        [FromQuery] string? search,
        [FromQuery] DeviceType[]? deviceTypes,
        [FromQuery] bool? isActive,
        [FromQuery] bool? unassignedOnly,
        [FromQuery] string? sortBy,
        [FromQuery] string? sortDirection,
        [FromQuery] int pageIndex = 0,
        [FromQuery] int pageSize = 20)
    {
        var result = await _mediator.Send(new GetDevices.Query
        {
            HospitalId = hospitalId,
            Search = search,
            DeviceTypes = deviceTypes,
            IsActive = isActive,
            UnassignedOnly = unassignedOnly,
            SortBy = sortBy,
            SortDirection = sortDirection,
            PageIndex = pageIndex,
            PageSize = pageSize
        });

        return this.ToActionResult(result);
    }

    /// <summary>
    /// Get device by ID
    /// </summary>
    [HttpGet("{deviceId:guid}")]
    public async Task<IActionResult> GetDeviceById(
        [FromRoute] Guid hospitalId,
        [FromRoute] Guid deviceId)
    {
        var result = await _mediator.Send(new GetDeviceById.Query
        {
            Id = deviceId,
            HospitalId = hospitalId
        });

        return this.ToActionResult(result);
    }

    /// <summary>
    /// Create a new device
    /// </summary>
    [HttpPost]
    public async Task<IActionResult> CreateDevice(
        [FromRoute] Guid hospitalId,
        [FromBody] CreateDevice.Command command)
    {
        command.HospitalId = hospitalId;

        var result = await _mediator.Send(command);
        return this.ToActionResult(result);
    }

    /// <summary>
    /// Update device information
    /// </summary>
    [HttpPut("{deviceId:guid}")]
    public async Task<IActionResult> UpdateDevice(
        [FromRoute] Guid hospitalId,
        [FromRoute] Guid deviceId,
        [FromBody] UpdateDevice.Command command)
    {
        command.Id = deviceId;
        command.HospitalId = hospitalId;

        var result = await _mediator.Send(command);
        return this.ToActionResult(result);
    }

    /// <summary>
    /// Permanently delete device and all associated health metrics
    /// </summary>
    [HttpDelete("{deviceId:guid}")]
    public async Task<IActionResult> DeleteDevice(
        [FromRoute] Guid hospitalId,
        [FromRoute] Guid deviceId)
    {
        var result = await _mediator.Send(new DeleteDevice.Command
        {
            Id = deviceId,
            HospitalId = hospitalId
        });

        return this.ToActionResult(result);
    }

    /// <summary>
    /// Activate device 
    /// </summary>
    [HttpPatch("{deviceId:guid}/activate")]
    public async Task<IActionResult> ActivateDevice(
        [FromRoute] Guid hospitalId,
        [FromRoute] Guid deviceId)
    {
        var result = await _mediator.Send(new ActivateDevice.Command
        {
            Id = deviceId,
            HospitalId = hospitalId
        });

        return this.ToActionResult(result);
    }

    /// <summary>
    /// Deactivate device (soft delete - sets IsActive to false)
    /// </summary>
    [HttpPatch("{deviceId:guid}/deactivate")]
    public async Task<IActionResult> DeactivateDevice(
        [FromRoute] Guid hospitalId,
        [FromRoute] Guid deviceId)
    {
        var result = await _mediator.Send(new DeactivateDevice.Command
        {
            Id = deviceId,
            HospitalId = hospitalId
        });

        return this.ToActionResult(result);
    }

    /// <summary>
    /// Get all devices assigned to a patient with pagination
    /// </summary>
    /// <remarks>
    /// Sort options: name, type, status, updatedat, createdat (default: createdat)
    /// SortDirection: asc (default), desc
    /// </remarks>
    [HttpGet("patient/{patientId:guid}")]
    public async Task<IActionResult> GetDevicesByPatientId(
        [FromRoute] Guid hospitalId,
        [FromRoute] Guid patientId,
        [FromQuery] string? sortBy,
        [FromQuery] string? sortDirection,
        [FromQuery] int pageIndex = 0,
        [FromQuery] int pageSize = 20)
    {
        var result = await _mediator.Send(new GetDevicesByPatientId.Query
        {
            HospitalId = hospitalId,
            PatientId = patientId,
            SortBy = sortBy,
            SortDirection = sortDirection,
            PageIndex = pageIndex,
            PageSize = pageSize
        });

        return this.ToActionResult(result);
    }

    /// <summary>
    /// Assign a device to a patient in this hospital
    /// </summary>
    [HttpPatch("{deviceId:guid}/assign-patient")]
    public async Task<IActionResult> AssignPatient(
        [FromRoute] Guid hospitalId,
        [FromRoute] Guid deviceId,
        [FromBody] AssignDevicePatient.Command command)
    {
        command.Id = deviceId;
        command.HospitalId = hospitalId;

        var result = await _mediator.Send(command);
        return this.ToActionResult(result);
    }

    /// <summary>
    /// Unassign a device from its currently assigned patient
    /// </summary>
    [HttpPatch("{deviceId:guid}/unassign-patient")]
    public async Task<IActionResult> UnassignPatient(
        [FromRoute] Guid hospitalId,
        [FromRoute] Guid deviceId)
    {
        var result = await _mediator.Send(new UnassignDevicePatient.Command
        {
            Id = deviceId,
            HospitalId = hospitalId
        });

        return this.ToActionResult(result);
    }

    /// <summary>
    /// Get patients in this hospital that a device can be assigned to
    /// </summary>
    [HttpGet("assignable-patients")]
    public async Task<IActionResult> GetAssignablePatients(
        [FromRoute] Guid hospitalId,
        [FromQuery] string? search)
    {
        var result = await _mediator.Send(new GetHospitalPatientsForAssignment.Query
        {
            HospitalId = hospitalId,
            Search = search
        });

        return this.ToActionResult(result);
    }
}
