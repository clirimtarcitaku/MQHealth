namespace MQHealth.Server.Infrastructure.Mqtt;

public class MqttOptions
{
    public string Host { get; set; } = "localhost";
    public int Port { get; set; } = 1883;
    public string ClientId { get; set; } = "mqhealth-api";
    public string? Username { get; set; }
    public string? Password { get; set; }

    /// <summary>
    /// Connect over TLS (the broker's 8883 listener). The broker certificate
    /// must be trusted by the host.
    /// </summary>
    public bool UseTls { get; set; }
    public string TelemetryTopic { get; set; } =
        "mqhealth/hospitals/+/patients/+/devices/+/metrics";
}
