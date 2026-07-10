namespace MQHealth.Server.Infrastructure.Mqtt;

public class MqttHealthMetricPayload
{
    public DateTime? MeasuredAtUtc { get; set; }

    public int? HeartRateBpm { get; set; }
    public decimal? BodyTemperatureCelsius { get; set; }
}
