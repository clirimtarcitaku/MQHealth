namespace MQHealth.Server.Domain.Entities;

/// <summary>
/// One sensitive request: who read patient data or changed users,
/// assignments, devices or hospitals, and whether it succeeded. No foreign
/// key to the user, so entries survive the user being deleted.
/// </summary>
public class AuditLog : IEntity<Guid>
{
    public Guid Id { get; set; }
    public Guid? UserId { get; set; }
    public required string Action { get; set; }
    public Guid? TargetId { get; set; }
    public bool Succeeded { get; set; }
    public int StatusCode { get; set; }
    public DateTime OccurredAt { get; set; }
}
