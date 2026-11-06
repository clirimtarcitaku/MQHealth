using Microsoft.Extensions.Diagnostics.HealthChecks;
using MQHealth.Server.Infrastructure.Persistance;

namespace MQHealth.Server.Infrastructure.Health;

public class DatabaseHealthCheck(AppDbContext dbContext) : IHealthCheck
{
    private readonly AppDbContext _dbContext = dbContext;

    public async Task<HealthCheckResult> CheckHealthAsync(
        HealthCheckContext context,
        CancellationToken cancellationToken = default)
    {
        return await _dbContext.Database.CanConnectAsync(cancellationToken)
            ? HealthCheckResult.Healthy()
            : HealthCheckResult.Unhealthy("Database is unreachable.");
    }
}
