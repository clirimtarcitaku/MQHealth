namespace MQHealth.Server.Infrastructure.Realtime;

/// <summary>A stored reading as pushed to clients.</summary>
public sealed record VitalsReading(
    Guid HospitalId,
    Guid PatientProfileId,
    Guid MedicalDeviceId,
    DateTime MeasuredAtUtc,
    int? HeartRateBpm,
    decimal? BodyTemperatureCelsius);
