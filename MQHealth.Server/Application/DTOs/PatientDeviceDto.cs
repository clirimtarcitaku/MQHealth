namespace MQHealth.Server.Application.DTOs;

/// <summary>
/// DTO for patient's assigned device in the dashboard
/// </summary>
public class PatientDeviceDto
{
    public Guid Id { get; set; }
    public string DeviceIdentifier { get; set; } = null!;
    public string? Name { get; set; }
    public string DeviceType { get; set; } = null!;
    public bool IsActive { get; set; }
    public int? LastHeartRateBpm { get; set; }
    public decimal? LastBodyTemperatureCelsius { get; set; }
    public DateTime? LastReadingAtUtc { get; set; }
    public int TotalReadingsCount { get; set; }
}
