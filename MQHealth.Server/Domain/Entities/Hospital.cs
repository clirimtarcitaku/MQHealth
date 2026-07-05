namespace MQHealth.Server.Domain.Entities;

public class Hospital : IEntity<Guid>
{
    public Guid Id { get; set; }

    public required string Name { get; set; }
    public required string Code { get; set; }

    public string? Address { get; set; }
    public string? City { get; set; }
    public string? Country { get; set; }
    public string? PhoneNumber { get; set; }
    public string? Email { get; set; }

    public bool IsActive { get; set; } = true;

    public HospitalConfiguration? Configuration { get; set; }
    public ICollection<UserHospitalMembership> UserHospitalMemberships { get; set; } = [];
    public ICollection<CareAssignment> CareAssignments { get; set; } = [];
    public ICollection<Room> Rooms { get; set; } = [];

    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
    public DateTime UpdatedAt { get; set; } = DateTime.UtcNow;
}