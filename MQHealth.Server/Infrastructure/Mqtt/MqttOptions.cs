namespace MQHealth.Server.Infrastructure.Mqtt;

public class MqttOptions
{
    public string Host { get; set; } = "localhost";
    public int Port { get; set; } = 1883;
    public string ClientId { get; set; } = "mqhealth-api";
    public string TelemetryTopic { get; set; } =
        "mqhealth/hospitals/+/patients/+/devices/+/metrics";
}
