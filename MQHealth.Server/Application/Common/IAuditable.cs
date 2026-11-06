namespace MQHealth.Server.Application.Common;

/// <summary>
/// Marks a request that is written to the audit log (see AuditBehavior).
/// Implement explicitly so the target id is not model-bound or serialized.
/// </summary>
public interface IAuditable
{
    /// <summary>The record the request reads or changes, if there is one.</summary>
    Guid? AuditTargetId { get; }
}
