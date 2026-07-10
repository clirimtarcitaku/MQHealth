using MQHealth.Server.Domain.Enums;

namespace MQHealth.Server.Domain.Entities;

public class MedicalDevice : IEntity<Guid>
{
    public Guid Id { get; set; }
    public Guid HospitalId { get; set; }
    public Hospital Hospital { get; set; } = null!;
    public Guid? PatientProfileId { get; set; }
    public PatientProfile PatientProfile { get; set; } = null!;
    public required string DeviceIdentifier { get; set; }
    public string? Name { get; set; }
    public DeviceType DeviceType { get; set; }
    public bool IsActive { get; set; } = true;
    public ICollection<PatientHealthMetric> HealthMetricReadings { get; set; } = [];
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
    public DateTime UpdatedAt { get; set; } = DateTime.UtcNow;
}