using MQHealth.Server.Domain.Entities;

namespace MQHealth.Server.Infrastructure.Authentication;

public class RefreshTokenRotationResult
{
    public bool Succeeded { get; init; }
    public User? User { get; init; }
    public string? NewToken { get; init; }

    public static RefreshTokenRotationResult Failure() =>
        new() { Succeeded = false };

    public static RefreshTokenRotationResult Success(User user, string newToken) =>
        new() { Succeeded = true, User = user, NewToken = newToken };
}

public interface IRefreshTokenService
{
    Task<string> GenerateAsync(
        User user,
        CancellationToken cancellationToken = default);

    Task<RefreshTokenRotationResult> ValidateAndRotateAsync(
        string rawToken,
        CancellationToken cancellationToken = default);

    Task RevokeAsync(
        string rawToken,
        CancellationToken cancellationToken = default);

    Task RevokeAllForUserAsync(
        Guid userId,
        CancellationToken cancellationToken = default);

    Task<int> DeleteStaleAsync(
        TimeSpan retention,
        CancellationToken cancellationToken = default);
}
