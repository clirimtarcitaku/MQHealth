using Microsoft.AspNetCore.Identity;
using MQHealth.Server.Domain.Enums;

namespace MQHealth.Server.Domain.Entities;

public class User : IdentityUser<Guid>
{
    public required string FirstName { get; set; }
    public required string LastName { get; set; } 
    public string? HomeAddress { get; set; }
    public UserRole Role { get; set; }
    public bool IsApproved { get; set; } = false;
    public bool Rejected { get; set; } = false;
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
    public DateTime UpdatedAt { get; set; } = DateTime.UtcNow;
}
