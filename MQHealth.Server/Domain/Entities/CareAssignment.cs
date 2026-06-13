using MQHealth.Server.Domain.Enums;

namespace MQHealth.Server.Domain.Entities;

public class CareAssignment : IEntity<Guid>
{
    public Guid Id { get; set; }

    public Guid DoctorProfileId { get; set; }
    public DoctorProfile DoctorProfile { get; set; } = null!;

    public Guid PatientProfileId { get; set; }
    public PatientProfile PatientProfile { get; set; } = null!;

    public Guid HospitalId { get; set; }
    public Hospital Hospital { get; set; } = null!;

    public CareAssignmentStatus Status { get; set; } = CareAssignmentStatus.Active;

    public DateTime AssignedAt { get; set; } = DateTime.UtcNow;
    public DateTime? EndedAt { get; set; }

    public Guid? AssignedByUserId { get; set; }
    public User? AssignedByUser { get; set; }

    public string? Notes { get; set; }
}