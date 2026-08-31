using System.Text.Json;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Options;
using MQTTnet;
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
            var json = args.ApplicationMessage.ConvertPayloadToString();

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
            var context = scope.ServiceProvider.GetRequiredService<AppDbContext>();

            var patientExists = await context.PatientProfiles
                .AnyAsync(x => x.Id == parsedTopic.PatientProfileId);

            if (!patientExists)
            {
                _logger.LogWarning(
                    "MQTT message ignored. PatientProfileId does not exist: {PatientProfileId}",
                    parsedTopic.PatientProfileId);

                return;
            }

            var hospitalExists = await context.Hospitals
                .AnyAsync(x => x.Id == parsedTopic.HospitalId);

            if (!hospitalExists)
            {
                _logger.LogWarning(
                    "MQTT message ignored. HospitalId does not exist: {HospitalId}",
                    parsedTopic.HospitalId);

                return;
            }

            var device = await context.MedicalDevices
                .FirstOrDefaultAsync(x =>
                    x.DeviceIdentifier == parsedTopic.DeviceIdentifier &&
                    x.PatientProfileId.HasValue &&
                    x.PatientProfileId.Value == parsedTopic.PatientProfileId);

            if (device is null)
            {
                _logger.LogError("Device not found for DeviceIdentifier {DeviceIdentifier} and PatientProfileId {PatientProfileId}",
                    parsedTopic.DeviceIdentifier,
                    parsedTopic.PatientProfileId);
                return;
            }

            var measuredAt = NormalizeUtc(payload.MeasuredAtUtc);

            var reading = new PatientHealthMetric
            {
                Id = Guid.NewGuid(),
                MedicalDeviceId = device.Id,
                HospitalId = parsedTopic.HospitalId,
                PatientProfileId = parsedTopic.PatientProfileId,
                MeasuredAtUtc = measuredAt,
                HeartRateBpm = payload.HeartRateBpm,
                BodyTemperatureCelsius = payload.BodyTemperatureCelsius,
                SourceTopic = topic,
                RawPayload = json,
                CreatedAt = DateTime.UtcNow
            };

            var current = await context.PatientHealthStates
                .FirstOrDefaultAsync(x => x.PatientProfileId == parsedTopic.PatientProfileId);

            if (current is null)
            {
                current = new PatientHealthState
                {
                    Id = Guid.NewGuid(),
                    PatientProfileId = parsedTopic.PatientProfileId,
                    HospitalId = parsedTopic.HospitalId,
                    MedicalDeviceId = device.Id,
                    HeartRateBpm = payload.HeartRateBpm,
                    BodyTemperatureCelsius = payload.BodyTemperatureCelsius,
                    MeasuredAtUtc = measuredAt,
                    CreatedAt = DateTime.UtcNow,
                    UpdatedAt = DateTime.UtcNow
                };

                context.PatientHealthStates.Add(current);
            }
            else
            {
                current.MedicalDeviceId = device.Id;
                current.HeartRateBpm = payload.HeartRateBpm;
                current.BodyTemperatureCelsius = payload.BodyTemperatureCelsius;
                current.MeasuredAtUtc = measuredAt;
                current.UpdatedAt = DateTime.UtcNow;
            }

            context.PatientHealthMetrics.Add(reading);
            await context.SaveChangesAsync();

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