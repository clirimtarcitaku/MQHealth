namespace MQHealth.Server.Application.DTOs;

public class RoomDto
{
    public Guid Id { get; set; }
    public Guid HospitalId { get; set; }
    public Guid? PatientProfileId { get; set; }
    public string RoomNumber { get; set; } = string.Empty;
    public int? FloorNumber { get; set; }
    public string? Department { get; set; }
    public string? RoomType { get; set; }
    public int Capacity { get; set; }
    public bool IsActive { get; set; }
    public DateTime CreatedAt { get; set; }
    public DateTime UpdatedAt { get; set; }
}