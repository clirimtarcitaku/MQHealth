namespace MQHealth.Server.Application.DTOs;

/// <summary>
/// DTO for a single patient health metric reading
/// </summary>
public class PatientHealthMetricDto
{
    public Guid Id { get; set; }
    public Guid MedicalDeviceId { get; set; }
    public string DeviceName { get; set; } = null!;
    public DateTime MeasuredAtUtc { get; set; }
    public int? HeartRateBpm { get; set; }
    public decimal? BodyTemperatureCelsius { get; set; }

    // Doctor dashboard: patient context (null when used from patient's own view)
    public Guid? PatientProfileId { get; set; }
    public string? PatientFullName { get; set; }
}
