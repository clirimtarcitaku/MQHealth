namespace MQHealth.Server.Application.DTOs;

public class ProfileDto
{
    public Guid Id { get; set; }
    public required string FirstName { get; set; }
    public required string LastName { get; set; }
    public required string Email { get; set; }
    public string? HomeAddress { get; set; }
    public string? ProfilePictureUrl { get; set; }
    public required string Role { get; set; }
    public required string Status { get; set; }
    public DateTime CreatedAt { get; set; }
    public DateTime UpdatedAt { get; set; }
}