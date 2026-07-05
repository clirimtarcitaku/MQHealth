using System.Text;
using System.Text.Json;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Options;
using MQTTnet;
using MQTTnet.Client;
using MQHealth.Server.Domain.Entities;
using MQHealth.Server.Infrastructure.Persistance;

namespace MQHealth.Server.Infrastructure.Mqtt;

public class MqttTelemetryBackgroundService : BackgroundService
{
    private readonly IServiceScopeFactory _scopeFactory;
    private readonly MqttOptions _options;
    private readonly ILogger<MqttTelemetryBackgroundService> _logger;
    private readonly MqttClientFactory _mqttFactory;
    private readonly IMqttClient _mqttClient;

    public MqttTelemetryBackgroundService(
        IServiceScopeFactory scopeFactory,
        IOptions<MqttOptions> options,
        ILogger<MqttTelemetryBackgroundService> logger)
    {
        _scopeFactory = scopeFactory;
        _options = options.Value;
        _logger = logger;
        _mqttFactory = new MqttClientFactory();
        _mqttClient = _mqttFactory.CreateMqttClient();
    }

    protected override async Task ExecuteAsync(CancellationToken stoppingToken)
    {
        _mqttClient.ApplicationMessageReceivedAsync += HandleMessageAsync;

        var clientOptions = new MqttClientOptionsBuilder()
            .WithClientId(_options.ClientId)
            .WithTcpServer(_options.Host, _options.Port)
            .Build();

        while (!stoppingToken.IsCancellationRequested)
        {
            try
            {
                if (!_mqttClient.IsConnected)
                {
                    await _mqttClient.ConnectAsync(clientOptions, stoppingToken);

                    var subscribeOptions = _mqttFactory
                        .CreateSubscribeOptionsBuilder()
                        .WithTopicFilter(x =>
                        {
                            x.WithTopic(_options.TelemetryTopic);
                            x.WithAtLeastOnceQoS();
                        })
                        .Build();

                    await _mqttClient.SubscribeAsync(subscribeOptions, stoppingToken);

                    _logger.LogInformation(
                        "MQTT connected to {Host}:{Port} and subscribed to {Topic}",
                        _options.Host,
                        _options.Port,
                        _options.TelemetryTopic);
                }

                await Task.Delay(TimeSpan.FromSeconds(5), stoppingToken);
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "MQTT connection failed. Retrying in 5 seconds.");
                await Task.Delay(TimeSpan.FromSeconds(5), stoppingToken);
            }
        }
    }

    private async Task HandleMessageAsync(MqttApplicationMessageReceivedEventArgs args)
    {
        try
        {
            var topic = args.ApplicationMessage.Topic;
            var json = Encoding.UTF8.GetString(args.ApplicationMessage.PayloadSegment);

            var parsedTopic = ParseTopic(topic);

            if (parsedTopic is null)
            {
                _logger.LogWarning("Invalid MQTT topic: {Topic}", topic);
                return;
            }

            var payload = JsonSerializer.Deserialize<MqttHealthMetricPayload>(
                json,
                new JsonSerializerOptions
                {
                    PropertyNameCaseInsensitive = true
                });

            if (payload is null)
            {
                _logger.LogWarning("Invalid MQTT payload: {Payload}", json);
                return;
            }

            await using var scope = _scopeFactory.CreateAsyncScope();
            var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();

            var patientExists = await db.PatientProfiles
                .AnyAsync(x => x.Id == parsedTopic.PatientProfileId);

            if (!patientExists)
            {
                _logger.LogWarning(
                    "MQTT message ignored. PatientProfileId does not exist: {PatientProfileId}",
                    parsedTopic.PatientProfileId);

                return;
            }

            var hospitalExists = await db.Hospitals
                .AnyAsync(x => x.Id == parsedTopic.HospitalId);

            if (!hospitalExists)
            {
                _logger.LogWarning(
                    "MQTT message ignored. HospitalId does not exist: {HospitalId}",
                    parsedTopic.HospitalId);

                return;
            }

            var device = await db.MedicalDevices
                .FirstOrDefaultAsync(x =>
                    x.DeviceIdentifier == parsedTopic.DeviceIdentifier &&
                    x.PatientProfileId == parsedTopic.PatientProfileId);

            if (device is null)
            {
                device = new MedicalDevice
                {
                    Id = Guid.NewGuid(),
                    HospitalId = parsedTopic.HospitalId,
                    PatientProfileId = parsedTopic.PatientProfileId,
                    DeviceIdentifier = parsedTopic.DeviceIdentifier,
                    Name = parsedTopic.DeviceIdentifier,
                    DeviceType = "Simulator",
                    IsActive = true,
                    CreatedAt = DateTime.UtcNow,
                    UpdatedAt = DateTime.UtcNow
                };

                db.MedicalDevices.Add(device);
            }

            var reading = new HealthMetricReading
            {
                Id = Guid.NewGuid(),
                MedicalDeviceId = device.Id,
                HospitalId = parsedTopic.HospitalId,
                PatientProfileId = parsedTopic.PatientProfileId,
                MeasuredAtUtc = NormalizeUtc(payload.MeasuredAtUtc),
                HeartRateBpm = payload.HeartRateBpm,
                Spo2Percentage = payload.Spo2Percentage,
                BodyTemperatureCelsius = payload.BodyTemperatureCelsius,
                SystolicBloodPressure = payload.SystolicBloodPressure,
                DiastolicBloodPressure = payload.DiastolicBloodPressure,
                RespiratoryRate = payload.RespiratoryRate,
                SourceTopic = topic,
                RawPayload = json,
                CreatedAt = DateTime.UtcNow
            };

            db.HealthMetricReadings.Add(reading);
            await db.SaveChangesAsync();

            _logger.LogInformation(
                "Saved health metric for PatientProfileId {PatientProfileId}, Device {DeviceIdentifier}",
                parsedTopic.PatientProfileId,
                parsedTopic.DeviceIdentifier);
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Failed to process MQTT telemetry message.");
        }
    }

    private static ParsedMqttTopic? ParseTopic(string topic)
    {
        var parts = topic.Split('/', StringSplitOptions.RemoveEmptyEntries);

        if (parts.Length != 8)
        {
            return null;
        }

        if (parts[0] != "mqhealth" ||
            parts[1] != "hospitals" ||
            parts[3] != "patients" ||
            parts[5] != "devices" ||
            parts[7] != "metrics")
        {
            return null;
        }

        if (!Guid.TryParse(parts[2], out var hospitalId))
        {
            return null;
        }

        if (!Guid.TryParse(parts[4], out var patientProfileId))
        {
            return null;
        }

        return new ParsedMqttTopic(
            hospitalId,
            patientProfileId,
            parts[6]);
    }

    private static DateTime NormalizeUtc(DateTime? value)
    {
        var dateTime = value ?? DateTime.UtcNow;

        return dateTime.Kind switch
        {
            DateTimeKind.Utc => dateTime,
            DateTimeKind.Local => dateTime.ToUniversalTime(),
            _ => DateTime.SpecifyKind(dateTime, DateTimeKind.Utc)
        };
    }

    private sealed record ParsedMqttTopic(
        Guid HospitalId,
        Guid PatientProfileId,
        string DeviceIdentifier);
}