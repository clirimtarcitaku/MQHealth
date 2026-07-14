using MQHealth.Server.Domain.Enums;

namespace MQHealth.Server.Application.DTOs;

public class MedicalDeviceDetailDto
{
    public Guid Id { get; set; }
    public Guid HospitalId { get; set; }
    public Guid? PatientProfileId { get; set; }
    public string? PatientName { get; set; }
    public required string DeviceIdentifier { get; set; }
    public string? Name { get; set; }
    public DeviceType DeviceType { get; set; }
    public bool IsActive { get; set; }
    public int HealthMetricReadingsCount { get; set; }
    public DateTime CreatedAt { get; set; }
    public DateTime UpdatedAt { get; set; }
}
