using Microsoft.EntityFrameworkCore;
using MQHealth.Server.Domain.Entities;
using MQHealth.Server.Domain.Enums;
using MQHealth.Server.Infrastructure.Persistance;
using System.Security.Cryptography;

namespace MQHealth.Server.Infrastructure.Authentication.Implementation;

public class RefreshTokenService(
    AppDbContext dbContext,
    IConfiguration configuration,
    IAccessTokenValidator accessTokenValidator)
        : IRefreshTokenService
{
    /// <summary>
    /// A token rotated this recently is treated as a benign race (two tabs
    /// refreshing at once) rather than token theft.
    /// </summary>
    private static readonly TimeSpan ReuseGracePeriod = TimeSpan.FromSeconds(30);

    private readonly AppDbContext _dbContext = dbContext;
    private readonly IConfiguration _configuration = configuration;
    private readonly IAccessTokenValidator _accessTokenValidator = accessTokenValidator;

    public async Task<string> GenerateAsync(
        User user,
        CancellationToken cancellationToken = default)
    {
        var rawToken = CreateRawToken();

        _dbContext.RefreshTokens.Add(NewToken(user.Id, Hash(rawToken)));

        await _dbContext.SaveChangesAsync(cancellationToken);

        return rawToken;
    }

    public async Task<RefreshTokenRotationResult> ValidateAndRotateAsync(
        string rawToken,
        CancellationToken cancellationToken = default)
    {
        var tokenHash = Hash(rawToken);
        var now = DateTime.UtcNow;

        var existingToken =
            await _dbContext.RefreshTokens
                .Include(x => x.User)
                .FirstOrDefaultAsync(
                    x => x.TokenHash == tokenHash,
                    cancellationToken);

        if (existingToken == null || existingToken.ExpiresAt < now)
        {
            return RefreshTokenRotationResult.Failure();
        }

        if (existingToken.User.Status != UserStatus.Approved)
        {
            await RevokeAllForUserAsync(existingToken.UserId, cancellationToken);

            return RefreshTokenRotationResult.Failure();
        }

        if (existingToken.RevokedAt != null)
        {
            var isRecentRotation =
                existingToken.ReplacedByTokenHash != null &&
                now - existingToken.RevokedAt.Value <= ReuseGracePeriod;

            if (!isRecentRotation)
            {
                await RevokeAllForUserAsync(existingToken.UserId, cancellationToken);

                return RefreshTokenRotationResult.Failure();
            }

            var siblingRawToken = CreateRawToken();

            _dbContext.RefreshTokens.Add(
                NewToken(existingToken.UserId, Hash(siblingRawToken)));

            await _dbContext.SaveChangesAsync(cancellationToken);

            return RefreshTokenRotationResult.Success(
                existingToken.User,
                siblingRawToken);
        }

        var newRawToken = CreateRawToken();
        var newTokenHash = Hash(newRawToken);

        existingToken.RevokedAt = now;
        existingToken.ReplacedByTokenHash = newTokenHash;

        _dbContext.RefreshTokens.Add(NewToken(existingToken.UserId, newTokenHash));

        await _dbContext.SaveChangesAsync(cancellationToken);

        return RefreshTokenRotationResult.Success(
            existingToken.User,
            newRawToken);
    }

    public async Task RevokeAsync(
        string rawToken,
        CancellationToken cancellationToken = default)
    {
        var tokenHash = Hash(rawToken);
        var now = DateTime.UtcNow;

        await _dbContext.RefreshTokens
            .Where(x => x.TokenHash == tokenHash && x.RevokedAt == null)
            .ExecuteUpdateAsync(
                s => s.SetProperty(x => x.RevokedAt, now),
                cancellationToken);
    }

    public async Task RevokeAllForUserAsync(
        Guid userId,
        CancellationToken cancellationToken = default)
    {
        var now = DateTime.UtcNow;

        await _dbContext.RefreshTokens
            .Where(x => x.UserId == userId && x.RevokedAt == null)
            .ExecuteUpdateAsync(
                s => s.SetProperty(x => x.RevokedAt, now),
                cancellationToken);

        // Access tokens are re-checked against fresh state on the next request.
        _accessTokenValidator.Forget(userId);
    }

    public Task<int> DeleteStaleAsync(
        TimeSpan retention,
        CancellationToken cancellationToken = default)
    {
        var cutoff = DateTime.UtcNow - retention;

        return _dbContext.RefreshTokens
            .Where(x =>
                x.ExpiresAt < cutoff ||
                (x.RevokedAt != null && x.RevokedAt < cutoff))
            .ExecuteDeleteAsync(cancellationToken);
    }

    private int RefreshTokenExpireDays =>
        _configuration.GetValue<int?>("Jwt:RefreshTokenExpireDays") ?? 14;

    private RefreshToken NewToken(Guid userId, string tokenHash) => new()
    {
        Id = Guid.NewGuid(),
        UserId = userId,
        TokenHash = tokenHash,
        ExpiresAt = DateTime.UtcNow.AddDays(RefreshTokenExpireDays)
    };

    private static string CreateRawToken() =>
        Convert.ToBase64String(RandomNumberGenerator.GetBytes(64));

    private static string Hash(string rawToken) =>
        Convert.ToBase64String(
            SHA256.HashData(System.Text.Encoding.UTF8.GetBytes(rawToken)));
}
