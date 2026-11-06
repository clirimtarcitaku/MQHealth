using Microsoft.AspNetCore.Identity;
using MQHealth.Server.Domain.Enums;

namespace MQHealth.Server.Domain.Entities;

public class User : IdentityUser<Guid>
{
    public required string FirstName { get; set; }
    public required string LastName { get; set; }
    public string? HomeAddress { get; set; }
    public UserRole Role { get; set; }
    public UserStatus Status { get; set; } = UserStatus.Pending;
    public bool MustChangePassword { get; set; }
    public string? ProfilePictureUrl { get; set; }
    public string? ProfilePictureFileName { get; set; }
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
    public DateTime UpdatedAt { get; set; } = DateTime.UtcNow;
    public ICollection<UserHospitalMembership> HospitalMemberships { get; set; } = [];
}