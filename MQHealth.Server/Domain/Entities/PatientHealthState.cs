namespace MQHealth.Server.Domain.Entities;

public class PatientHealthState : IEntity<Guid>
{
    public Guid Id { get; set; }
    public Guid PatientProfileId { get; set; }
    public PatientProfile PatientProfile { get; set; } = null!;
    public Guid HospitalId { get; set; }
    public Hospital Hospital { get; set; } = null!;
    public Guid MedicalDeviceId { get; set; }
    public MedicalDevice MedicalDevice { get; set; } = null!;
    public int? HeartRateBpm { get; set; }
    public decimal? BodyTemperatureCelsius { get; set; }
    public DateTime MeasuredAtUtc { get; set; }
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
    public DateTime UpdatedAt { get; set; } = DateTime.UtcNow;
}