namespace MQHealth.Server.Domain.Entities;

public class DoctorProfile : IEntity<Guid>
{
    public Guid Id { get; set; }

    public Guid UserId { get; set; }
    public User User { get; set; } = null!;

    public string? Specialty { get; set; }
    public string? LicenseNumber { get; set; }
    public string? Biography { get; set; }

    public bool IsCompleted { get; set; } = false;

    public ICollection<CareAssignment> CareAssignments { get; set; } = [];

    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
    public DateTime UpdatedAt { get; set; } = DateTime.UtcNow;
}