namespace MQHealth.Server.Infrastructure.Authentication;

/// <summary>
/// Once a day, deletes refresh tokens that expired or were revoked more than
/// 30 days ago, so the table doesn't grow with every login.
/// </summary>
public class RefreshTokenCleanupService(
    IServiceScopeFactory scopeFactory,
    ILogger<RefreshTokenCleanupService> logger)
        : BackgroundService
{
    private static readonly TimeSpan Interval = TimeSpan.FromDays(1);
    private static readonly TimeSpan Retention = TimeSpan.FromDays(30);

    protected override async Task ExecuteAsync(CancellationToken stoppingToken)
    {
        using var timer = new PeriodicTimer(Interval);

        do
        {
            try
            {
                await using var scope = scopeFactory.CreateAsyncScope();

                var refreshTokenService = scope.ServiceProvider
                    .GetRequiredService<IRefreshTokenService>();

                var deleted = await refreshTokenService.DeleteStaleAsync(
                    Retention,
                    stoppingToken);

                if (deleted > 0)
                {
                    logger.LogInformation("Deleted {Count} stale refresh tokens.", deleted);
                }
            }
            catch (Exception ex) when (ex is not OperationCanceledException)
            {
                logger.LogError(ex, "Refresh token cleanup failed.");
            }
        }
        while (await timer.WaitForNextTickAsync(stoppingToken));
    }
}
