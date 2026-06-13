namespace MQHealth.Server.Domain.Entities;

public class Room : IEntity<Guid>
{
    public Guid Id { get; set; }

    public Guid HospitalId { get; set; }
    public Hospital Hospital { get; set; } = null!;

    public Guid? PatientProfileId { get; set; }
    public PatientProfile? PatientProfile { get; set; }

    public required string RoomNumber { get; set; }

    public int? FloorNumber { get; set; }
    public string? Department { get; set; }
    public string? RoomType { get; set; }

    public int Capacity { get; set; } = 1;
    public bool IsActive { get; set; } = true;

    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
    public DateTime UpdatedAt { get; set; } = DateTime.UtcNow;
}