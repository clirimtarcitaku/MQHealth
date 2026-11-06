using System.Text.Json;
using Microsoft.Extensions.Options;
using MQTTnet;

namespace MQHealth.Server.Infrastructure.Mqtt;

public class MqttTelemetryBackgroundService : BackgroundService
{
    private static readonly JsonSerializerOptions JsonOptions = new()
    {
        PropertyNameCaseInsensitive = true
    };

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

    public bool IsConnected => _mqttClient.IsConnected;

    protected override async Task ExecuteAsync(CancellationToken stoppingToken)
    {
        _mqttClient.ApplicationMessageReceivedAsync += args =>
            HandleMessageAsync(args, stoppingToken);

        var optionsBuilder = new MqttClientOptionsBuilder()
            .WithClientId(_options.ClientId)
            .WithTcpServer(_options.Host, _options.Port)
            // Persistent session: QoS 1 messages published while the API was
            // disconnected are delivered after it reconnects.
            .WithCleanSession(false);

        if (!string.IsNullOrWhiteSpace(_options.Username))
        {
            optionsBuilder.WithCredentials(_options.Username, _options.Password);
        }

        if (_options.UseTls)
        {
            optionsBuilder.WithTlsOptions(tls => tls.UseTls());
        }

        var clientOptions = optionsBuilder.Build();

        while (!stoppingToken.IsCancellationRequested)
        {
            try
            {
                if (!_mqttClient.IsConnected)
                {
                    var connectResult = await _mqttClient.ConnectAsync(clientOptions, stoppingToken);

                    if (!connectResult.IsSessionPresent)
                    {
                        var subscribeOptions = _mqttFactory
                            .CreateSubscribeOptionsBuilder()
                            .WithTopicFilter(x =>
                            {
                                x.WithTopic(_options.TelemetryTopic);
                                x.WithAtLeastOnceQoS();
                            })
                            .Build();

                        await _mqttClient.SubscribeAsync(subscribeOptions, stoppingToken);
                    }

                    _logger.LogInformation(
                        "MQTT connected to {Host}:{Port} and subscribed to {Topic}",
                        _options.Host,
                        _options.Port,
                        _options.TelemetryTopic);
                }

                await Task.Delay(TimeSpan.FromSeconds(5), stoppingToken);
            }
            catch (OperationCanceledException) when (stoppingToken.IsCancellationRequested)
            {
                break;
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "MQTT connection failed. Retrying in 5 seconds.");
                await Task.Delay(TimeSpan.FromSeconds(5), stoppingToken);
            }
        }
    }

    private async Task HandleMessageAsync(
        MqttApplicationMessageReceivedEventArgs args,
        CancellationToken stoppingToken)
    {
        var topic = args.ApplicationMessage.Topic;

        try
        {
            var json = args.ApplicationMessage.ConvertPayloadToString();

            MqttHealthMetricPayload? payload;

            try
            {
                payload = JsonSerializer.Deserialize<MqttHealthMetricPayload>(json, JsonOptions);
            }
            catch (JsonException)
            {
                payload = null;
            }

            await using var scope = _scopeFactory.CreateAsyncScope();
            var ingestor = scope.ServiceProvider.GetRequiredService<TelemetryIngestor>();

            var result = await ingestor.IngestAsync(topic, payload, json, stoppingToken);

            if (result == TelemetryIngestResult.Duplicate)
            {
                _logger.LogDebug("Duplicate MQTT message on {Topic} skipped.", topic);
            }
            else if (result != TelemetryIngestResult.Saved)
            {
                _logger.LogWarning(
                    "MQTT message on {Topic} ignored: {Reason}",
                    topic,
                    result);
            }
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Failed to process MQTT telemetry message on {Topic}.", topic);
        }
    }
}
