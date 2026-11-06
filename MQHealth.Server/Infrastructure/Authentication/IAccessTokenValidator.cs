namespace MQHealth.Server.Infrastructure.Authentication;

public interface IAccessTokenValidator
{
    /// <summary>
    /// True when the user still exists, is approved and the token's security
    /// stamp matches the current one.
    /// </summary>
    Task<bool> IsValidAsync(
        Guid userId,
        string? securityStamp,
        CancellationToken cancellationToken = default);

    /// <summary>
    /// Drops the cached state for a user so the next request re-reads it.
    /// </summary>
    void Forget(Guid userId);
}
