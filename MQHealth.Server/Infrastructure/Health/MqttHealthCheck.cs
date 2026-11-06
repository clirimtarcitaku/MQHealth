using Microsoft.Extensions.Diagnostics.HealthChecks;
using MQHealth.Server.Infrastructure.Mqtt;

namespace MQHealth.Server.Infrastructure.Health;

/// <summary>
/// Degraded rather than unhealthy: the API keeps serving stored data while
/// the broker is down, it just stops receiving new readings.
/// </summary>
public class MqttHealthCheck(MqttTelemetryBackgroundService telemetryService) : IHealthCheck
{
    private readonly MqttTelemetryBackgroundService _telemetryService = telemetryService;

    public Task<HealthCheckResult> CheckHealthAsync(
        HealthCheckContext context,
        CancellationToken cancellationToken = default)
    {
        return Task.FromResult(_telemetryService.IsConnected
            ? HealthCheckResult.Healthy()
            : HealthCheckResult.Degraded("Not connected to the MQTT broker."));
    }
}
