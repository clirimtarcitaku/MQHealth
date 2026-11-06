using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;
using MQHealth.Server.Domain.Enums;
using MQHealth.Server.Infrastructure.Authentication;
using MQHealth.Server.Infrastructure.Mqtt;

namespace MQHealth.Server.Tests;

public class RefreshTokenTests
{
    private static Task<T> WithTokens<T>(TestHost host, Func<IRefreshTokenService, Task<T>> action) =>
        host.Run(sp => action(sp.GetRequiredService<IRefreshTokenService>()));

    [Fact]
    public async Task Rejected_user_cannot_refresh_and_loses_all_sessions()
    {
        await using var host = new TestHost();
        var user = await host.AddUserAsync(UserRole.Doctor);
        var token = await WithTokens(host, s => s.GenerateAsync(user));

        await host.Db(db => db.Users
            .Where(x => x.Id == user.Id)
            .ExecuteUpdateAsync(s => s.SetProperty(x => x.Status, UserStatus.Rejected)));

        var rotation = await WithTokens(host, s => s.ValidateAndRotateAsync(token));

        Assert.False(rotation.Succeeded);
        Assert.False(await host.Db(db => db.RefreshTokens.AnyAsync(x => x.UserId == user.Id && x.RevokedAt == null)));
    }

    [Fact]
    public async Task Two_tabs_refreshing_with_the_same_cookie_both_succeed()
    {
        await using var host = new TestHost();
        var user = await host.AddUserAsync(UserRole.Patient);
        var token = await WithTokens(host, s => s.GenerateAsync(user));

        var first = await WithTokens(host, s => s.ValidateAndRotateAsync(token));
        var second = await WithTokens(host, s => s.ValidateAndRotateAsync(token));

        Assert.True(first.Succeeded);
        Assert.True(second.Succeeded);
        Assert.NotEqual(first.NewToken, second.NewToken);
    }

    [Fact]
    public async Task Reusing_an_old_rotated_token_revokes_every_session()
    {
        await using var host = new TestHost();
        var user = await host.AddUserAsync(UserRole.Patient);
        var token = await WithTokens(host, s => s.GenerateAsync(user));
        var rotated = await WithTokens(host, s => s.ValidateAndRotateAsync(token));

        // Pretend the rotation happened long ago (outside the grace window).
        await host.Db(db => db.RefreshTokens
            .Where(x => x.UserId == user.Id && x.RevokedAt != null)
            .ExecuteUpdateAsync(s => s.SetProperty(x => x.RevokedAt, DateTime.UtcNow.AddMinutes(-10))));

        var reuse = await WithTokens(host, s => s.ValidateAndRotateAsync(token));
        var stillValid = await WithTokens(host, s => s.ValidateAndRotateAsync(rotated.NewToken!));

        Assert.False(reuse.Succeeded);
        Assert.False(stillValid.Succeeded);
    }
}

public class TelemetryTests
{
    private static string Topic(Guid hospitalId, Guid patientProfileId, string device) =>
        $"mqhealth/hospitals/{hospitalId}/patients/{patientProfileId}/devices/{device}/metrics";

    private static Task<TelemetryIngestResult> Ingest(TestHost host, string topic, MqttHealthMetricPayload payload) =>
        host.Run(sp => sp.GetRequiredService<TelemetryIngestor>().IngestAsync(topic, payload, "{}"));

    [Fact]
    public async Task Older_reading_is_stored_but_does_not_overwrite_the_current_state()
    {
        await using var host = new TestHost();
        var hospital = await host.AddHospitalAsync();
        var patient = await host.AddUserAsync(UserRole.Patient, hospitalId: hospital.Id);
        var patientProfileId = await host.PatientProfileIdAsync(patient.Id);
        var device = await host.AddDeviceAsync(hospital.Id, patientProfileId);
        var topic = Topic(hospital.Id, patientProfileId, device.DeviceIdentifier);
        var now = DateTime.UtcNow;

        Assert.Equal(TelemetryIngestResult.Saved, await Ingest(host, topic,
            new MqttHealthMetricPayload { MeasuredAtUtc = now, HeartRateBpm = 80 }));
        Assert.Equal(TelemetryIngestResult.Saved, await Ingest(host, topic,
            new MqttHealthMetricPayload { MeasuredAtUtc = now.AddMinutes(-5), HeartRateBpm = 60 }));

        var state = await host.Db(db => db.PatientHealthStates.SingleAsync(x => x.PatientProfileId == patientProfileId));
        Assert.Equal(80, state.HeartRateBpm);
        Assert.Equal(2, await host.Db(db => db.PatientHealthMetrics.CountAsync(x => x.PatientProfileId == patientProfileId)));
    }

    [Fact]
    public async Task Inactive_device_is_ignored()
    {
        await using var host = new TestHost();
        var hospital = await host.AddHospitalAsync();
        var patient = await host.AddUserAsync(UserRole.Patient, hospitalId: hospital.Id);
        var patientProfileId = await host.PatientProfileIdAsync(patient.Id);
        var device = await host.AddDeviceAsync(hospital.Id, patientProfileId, isActive: false);

        var result = await Ingest(host, Topic(hospital.Id, patientProfileId, device.DeviceIdentifier),
            new MqttHealthMetricPayload { HeartRateBpm = 72 });

        Assert.Equal(TelemetryIngestResult.UnknownDevice, result);
    }

    [Fact]
    public async Task Device_published_under_another_hospital_is_ignored()
    {
        await using var host = new TestHost();
        var hospital = await host.AddHospitalAsync();
        var otherHospital = await host.AddHospitalAsync();
        var patient = await host.AddUserAsync(UserRole.Patient, hospitalId: hospital.Id);
        var patientProfileId = await host.PatientProfileIdAsync(patient.Id);
        var device = await host.AddDeviceAsync(hospital.Id, patientProfileId);

        var result = await Ingest(host, Topic(otherHospital.Id, patientProfileId, device.DeviceIdentifier),
            new MqttHealthMetricPayload { HeartRateBpm = 72 });

        Assert.Equal(TelemetryIngestResult.UnknownDevice, result);
    }

    [Theory]
    [InlineData(null, null)]
    [InlineData(500, null)]
    [InlineData(null, 60.0)]
    public async Task Implausible_vitals_are_rejected(int? heartRate, double? temperature)
    {
        await using var host = new TestHost();
        var hospital = await host.AddHospitalAsync();

        var result = await Ingest(host, Topic(hospital.Id, Guid.NewGuid(), "dev"),
            new MqttHealthMetricPayload
            {
                HeartRateBpm = heartRate,
                BodyTemperatureCelsius = (decimal?)temperature
            });

        Assert.Equal(TelemetryIngestResult.InvalidPayload, result);
    }
}
