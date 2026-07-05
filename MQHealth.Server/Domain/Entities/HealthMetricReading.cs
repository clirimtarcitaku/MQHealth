namespace MQHealth.Server.Domain.Entities;

public class HealthMetricReading : IEntity<Guid>
{
    public Guid Id { get; set; }

    public Guid MedicalDeviceId { get; set; }
    public MedicalDevice MedicalDevice { get; set; } = null!;

    public Guid HospitalId { get; set; }
    public Hospital Hospital { get; set; } = null!;

    public Guid PatientProfileId { get; set; }
    public PatientProfile PatientProfile { get; set; } = null!;

    public DateTime MeasuredAtUtc { get; set; }

    public int? HeartRateBpm { get; set; }
    public int? Spo2Percentage { get; set; }
    public decimal? BodyTemperatureCelsius { get; set; }
    public int? SystolicBloodPressure { get; set; }
    public int? DiastolicBloodPressure { get; set; }
    public int? RespiratoryRate { get; set; }

    public string? SourceTopic { get; set; }
    public string? RawPayload { get; set; }

    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
}