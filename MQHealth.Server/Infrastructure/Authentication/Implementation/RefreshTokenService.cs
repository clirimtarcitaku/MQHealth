using Microsoft.EntityFrameworkCore;
using MQHealth.Server.Domain.Entities;
using MQHealth.Server.Infrastructure.Persistance;
using System.Security.Cryptography;

namespace MQHealth.Server.Infrastructure.Authentication.Implementation;

public class RefreshTokenService(
    AppDbContext dbContext,
    IConfiguration configuration)
        : IRefreshTokenService
{
    private readonly AppDbContext _dbContext = dbContext;
    private readonly IConfiguration _configuration = configuration;

    public async Task<string> GenerateAsync(
        User user,
        CancellationToken cancellationToken = default)
    {
        var rawToken = CreateRawToken();

        _dbContext.RefreshTokens.Add(new RefreshToken
        {
            Id = Guid.NewGuid(),
            UserId = user.Id,
            TokenHash = Hash(rawToken),
            ExpiresAt = DateTime.UtcNow.AddDays(RefreshTokenExpireDays)
        });

        await _dbContext.SaveChangesAsync(cancellationToken);

        return rawToken;
    }

    public async Task<RefreshTokenRotationResult> ValidateAndRotateAsync(
        string rawToken,
        CancellationToken cancellationToken = default)
    {
        var tokenHash = Hash(rawToken);

        var existingToken =
            await _dbContext.RefreshTokens
                .Include(x => x.User)
                .FirstOrDefaultAsync(
                    x => x.TokenHash == tokenHash,
                    cancellationToken);

        if (existingToken == null)
        {
            return RefreshTokenRotationResult.Failure();
        }

        if (existingToken.RevokedAt != null)
        {
            await RevokeAllForUserAsync(
                existingToken.UserId,
                cancellationToken);

            return RefreshTokenRotationResult.Failure();
        }

        if (existingToken.ExpiresAt < DateTime.UtcNow)
        {
            return RefreshTokenRotationResult.Failure();
        }

        var newRawToken = CreateRawToken();
        var newTokenHash = Hash(newRawToken);

        existingToken.RevokedAt = DateTime.UtcNow;
        existingToken.ReplacedByTokenHash = newTokenHash;

        _dbContext.RefreshTokens.Add(new RefreshToken
        {
            Id = Guid.NewGuid(),
            UserId = existingToken.UserId,
            TokenHash = newTokenHash,
            ExpiresAt = DateTime.UtcNow.AddDays(RefreshTokenExpireDays)
        });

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

        var existingToken =
            await _dbContext.RefreshTokens
                .FirstOrDefaultAsync(
                    x => x.TokenHash == tokenHash,
                    cancellationToken);

        if (existingToken == null || existingToken.RevokedAt != null)
        {
            return;
        }

        existingToken.RevokedAt = DateTime.UtcNow;

        await _dbContext.SaveChangesAsync(cancellationToken);
    }

    private int RefreshTokenExpireDays =>
        _configuration.GetValue<int?>("Jwt:RefreshTokenExpireDays") ?? 14;

    private async Task RevokeAllForUserAsync(
        Guid userId,
        CancellationToken cancellationToken)
    {
        var activeTokens =
            await _dbContext.RefreshTokens
                .Where(x => x.UserId == userId && x.RevokedAt == null)
                .ToListAsync(cancellationToken);

        foreach (var token in activeTokens)
        {
            token.RevokedAt = DateTime.UtcNow;
        }

        await _dbContext.SaveChangesAsync(cancellationToken);
    }

    private static string CreateRawToken() =>
        Convert.ToBase64String(RandomNumberGenerator.GetBytes(64));

    private static string Hash(string rawToken) =>
        Convert.ToBase64String(
            SHA256.HashData(System.Text.Encoding.UTF8.GetBytes(rawToken)));
}
