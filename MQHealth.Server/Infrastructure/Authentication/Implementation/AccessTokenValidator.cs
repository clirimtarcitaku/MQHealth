using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Caching.Memory;
using MQHealth.Server.Domain.Enums;
using MQHealth.Server.Infrastructure.Persistance;

namespace MQHealth.Server.Infrastructure.Authentication.Implementation;

/// <summary>
/// Checks every access token against the user's current state. The state is
/// cached briefly so this costs at most one small query per user every
/// <see cref="CacheDuration"/>; changes made on this instance evict the cache
/// right away.
/// </summary>
public class AccessTokenValidator(
    AppDbContext dbContext,
    IMemoryCache cache)
        : IAccessTokenValidator
{
    private static readonly TimeSpan CacheDuration = TimeSpan.FromSeconds(30);

    private readonly AppDbContext _dbContext = dbContext;
    private readonly IMemoryCache _cache = cache;

    public async Task<bool> IsValidAsync(
        Guid userId,
        string? securityStamp,
        CancellationToken cancellationToken = default)
    {
        if (string.IsNullOrEmpty(securityStamp))
        {
            return false;
        }

        var state = await _cache.GetOrCreateAsync(CacheKey(userId), async entry =>
        {
            entry.AbsoluteExpirationRelativeToNow = CacheDuration;

            return await _dbContext.Users
                .AsNoTracking()
                .Where(x => x.Id == userId)
                .Select(x => new UserTokenState(x.SecurityStamp, x.Status))
                .FirstOrDefaultAsync(cancellationToken);
        });

        return state != null &&
               state.Status == UserStatus.Approved &&
               state.SecurityStamp == securityStamp;
    }

    public void Forget(Guid userId) =>
        _cache.Remove(CacheKey(userId));

    private static string CacheKey(Guid userId) => $"access-token-state:{userId}";

    private sealed record UserTokenState(string? SecurityStamp, UserStatus Status);
}
