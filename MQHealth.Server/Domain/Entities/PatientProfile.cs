using MQHealth.Server.Domain.Enums;

namespace MQHealth.Server.Domain.Entities;

public class PatientProfile : IEntity<Guid>
{
    public Guid Id { get; set; }

    public Guid UserId { get; set; }
    public User User { get; set; } = null!;

    public string? Mrn { get; set; }
    public string? Csn { get; set; }

    public DateOnly? DateOfBirth { get; set; }
    public Gender? Gender { get; set; }

    public string? EmergencyContactName { get; set; }
    public string? EmergencyContactPhone { get; set; }

    public bool IsCompleted { get; set; } = false;

    public ICollection<CareAssignment> CareAssignments { get; set; } = [];
    public ICollection<Room> Rooms { get; set; } = [];

    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
    public DateTime UpdatedAt { get; set; } = DateTime.UtcNow;
}