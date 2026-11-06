using Microsoft.EntityFrameworkCore;
using MQHealth.Server.Domain.Entities;
using MQHealth.Server.Infrastructure.Persistance;
using MQHealth.Server.Infrastructure.Realtime;

namespace MQHealth.Server.Infrastructure.Mqtt;

public enum TelemetryIngestResult
{
    Saved,
    InvalidTopic,
    InvalidPayload,
    UnknownDevice,
    Duplicate
}

/// <summary>
/// Validates one MQTT telemetry message and stores it: the reading is always
/// appended, while the patient's current state only moves forward in time.
/// </summary>
public class TelemetryIngestor(
    AppDbContext context,
    IVitalsPublisher vitalsPublisher)
{
    private const int MinHeartRate = 20;
    private const int MaxHeartRate = 300;
    private const decimal MinTemperature = 25m;
    private const decimal MaxTemperature = 45m;

    private readonly AppDbContext _context = context;
    private readonly IVitalsPublisher _vitalsPublisher = vitalsPublisher;

    public async Task<TelemetryIngestResult> IngestAsync(
        string topic,
        MqttHealthMetricPayload? payload,
        string rawPayload,
        CancellationToken cancellationToken = default)
    {
        var parsedTopic = ParseTopic(topic);

        if (parsedTopic is null)
        {
            return TelemetryIngestResult.InvalidTopic;
        }

        if (payload is null || !HasPlausibleVitals(payload))
        {
            return TelemetryIngestResult.InvalidPayload;
        }

        // One lookup covers patient, hospital and device: the device must be
        // active, belong to the topic's hospital and be assigned to the patient.
        var deviceId = await _context.MedicalDevices
            .Where(x =>
                x.DeviceIdentifier == parsedTopic.DeviceIdentifier &&
                x.HospitalId == parsedTopic.HospitalId &&
                x.PatientProfileId == parsedTopic.PatientProfileId &&
                x.IsActive)
            .Select(x => (Guid?)x.Id)
            .FirstOrDefaultAsync(cancellationToken);

        if (deviceId is null)
        {
            return TelemetryIngestResult.UnknownDevice;
        }

        var now = DateTime.UtcNow;
        var measuredAt = NormalizeUtc(payload.MeasuredAtUtc, now);

        _context.PatientHealthMetrics.Add(new PatientHealthMetric
        {
            Id = Guid.NewGuid(),
            MedicalDeviceId = deviceId.Value,
            HospitalId = parsedTopic.HospitalId,
            PatientProfileId = parsedTopic.PatientProfileId,
            MeasuredAtUtc = measuredAt,
            HeartRateBpm = payload.HeartRateBpm,
            BodyTemperatureCelsius = payload.BodyTemperatureCelsius,
            SourceTopic = topic,
            RawPayload = rawPayload,
            CreatedAt = now
        });

        var current = await _context.PatientHealthStates
            .FirstOrDefaultAsync(
                x => x.PatientProfileId == parsedTopic.PatientProfileId,
                cancellationToken);

        if (current is null)
        {
            _context.PatientHealthStates.Add(new PatientHealthState
            {
                Id = Guid.NewGuid(),
                PatientProfileId = parsedTopic.PatientProfileId,
                HospitalId = parsedTopic.HospitalId,
                MedicalDeviceId = deviceId.Value,
                HeartRateBpm = payload.HeartRateBpm,
                BodyTemperatureCelsius = payload.BodyTemperatureCelsius,
                MeasuredAtUtc = measuredAt,
                CreatedAt = now,
                UpdatedAt = now
            });
        }
        else if (measuredAt >= current.MeasuredAtUtc)
        {
            current.HospitalId = parsedTopic.HospitalId;
            current.MedicalDeviceId = deviceId.Value;
            current.HeartRateBpm = payload.HeartRateBpm;
            current.BodyTemperatureCelsius = payload.BodyTemperatureCelsius;
            current.MeasuredAtUtc = measuredAt;
            current.UpdatedAt = now;
        }

        try
        {
            await _context.SaveChangesAsync(cancellationToken);
        }
        catch (DbUpdateException)
        {
            // QoS 1 redelivery: this exact reading is already stored.
            if (await IsDuplicateAsync(deviceId.Value, measuredAt, cancellationToken))
            {
                return TelemetryIngestResult.Duplicate;
            }

            throw;
        }

        _vitalsPublisher.Publish(new VitalsReading(
            parsedTopic.HospitalId,
            parsedTopic.PatientProfileId,
            deviceId.Value,
            measuredAt,
            payload.HeartRateBpm,
            payload.BodyTemperatureCelsius));

        return TelemetryIngestResult.Saved;
    }

    private async Task<bool> IsDuplicateAsync(
        Guid deviceId,
        DateTime measuredAt,
        CancellationToken cancellationToken)
    {
        _context.ChangeTracker.Clear();

        return await _context.PatientHealthMetrics.AnyAsync(
            x => x.MedicalDeviceId == deviceId && x.MeasuredAtUtc == measuredAt,
            cancellationToken);
    }

    private static bool HasPlausibleVitals(MqttHealthMetricPayload payload)
    {
        if (payload.HeartRateBpm is null && payload.BodyTemperatureCelsius is null)
        {
            return false;
        }

        if (payload.HeartRateBpm is { } heartRate &&
            (heartRate < MinHeartRate || heartRate > MaxHeartRate))
        {
            return false;
        }

        if (payload.BodyTemperatureCelsius is { } temperature &&
            (temperature < MinTemperature || temperature > MaxTemperature))
        {
            return false;
        }

        return true;
    }

    public static ParsedMqttTopic? ParseTopic(string topic)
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

    private static DateTime NormalizeUtc(DateTime? value, DateTime now)
    {
        var dateTime = value ?? now;

        var utc = dateTime.Kind switch
        {
            DateTimeKind.Utc => dateTime,
            DateTimeKind.Local => dateTime.ToUniversalTime(),
            _ => DateTime.SpecifyKind(dateTime, DateTimeKind.Utc)
        };

        // A device with a skewed clock must not push the current state into the future.
        return utc > now.AddMinutes(5) ? now : utc;
    }
}

public sealed record ParsedMqttTopic(
    Guid HospitalId,
    Guid PatientProfileId,
    string DeviceIdentifier);
