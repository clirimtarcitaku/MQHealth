namespace MQHealth.Server.Infrastructure.Mqtt;

public class MqttHealthMetricPayload
{
    public DateTime? MeasuredAtUtc { get; set; }

    public int? HeartRateBpm { get; set; }
    public int? Spo2Percentage { get; set; }
    public decimal? BodyTemperatureCelsius { get; set; }
    public int? SystolicBloodPressure { get; set; }
    public int? DiastolicBloodPressure { get; set; }
    public int? RespiratoryRate { get; set; }
}
