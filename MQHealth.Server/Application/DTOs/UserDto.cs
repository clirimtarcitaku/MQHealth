using MQHealth.Server.Domain.Enums;

namespace MQHealth.Server.Application.DTOs;

public class UserDto
{
    public Guid Id { get; set; }
    public required string FirstName { get; set; }
    public required string LastName { get; set; }
    public required string Email { get; set; }
    public string? HomeAddress { get; set; }
    public required string Role { get; set; }
    public bool IsApproved { get; set; }
    public bool Rejected { get; set; }
    public DateTime CreatedAt { get; set; }
    public DateTime UpdatedAt { get; set; }
}
