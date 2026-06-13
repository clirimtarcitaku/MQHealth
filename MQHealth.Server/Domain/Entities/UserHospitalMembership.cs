using MQHealth.Server.Domain.Enums;

namespace MQHealth.Server.Domain.Entities;

public class UserHospitalMembership : IEntity<Guid>
{
    public Guid Id { get; set; }

    public Guid UserId { get; set; }
    public User User { get; set; } = null!;

    public Guid HospitalId { get; set; }
    public Hospital Hospital { get; set; } = null!;

    public UserRole Role { get; set; }
    public UserStatus Status { get; set; } = UserStatus.Pending;

    public bool IsPrimary { get; set; }

    public DateTime RequestedAt { get; set; } = DateTime.UtcNow;
    public DateTime? ApprovedAt { get; set; }

    public Guid? ApprovedByUserId { get; set; }
    public User? ApprovedByUser { get; set; }
}