using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;
using MQHealth.Server.Domain.Entities;
using MQHealth.Server.Domain.Enums;
using MQHealth.Server.Features.Auth.Commands;
using MQHealth.Server.Features.Users.Commands;
using MQHealth.Server.Infrastructure.Authentication;
using MQHealth.Server.Infrastructure.Mqtt;

namespace MQHealth.Server.Tests;

public class LoginTests
{
    [Fact]
    public async Task Unknown_email_and_locked_account_get_the_same_answer()
    {
        await using var host = new TestHost();
        var user = await host.AddUserAsync(UserRole.Doctor);

        var unknown = await host.Send(new Login.Command { Email = "nobody@test.local", Password = "Password123" });

        for (var i = 0; i < 5; i++)
        {
            await host.Send(new Login.Command { Email = user.Email!, Password = "wrong-password" });
        }

        // Locked now, even with the right password.
        var locked = await host.Send(new Login.Command { Email = user.Email!, Password = "Password123" });

        Assert.False(locked.IsSuccess);
        Assert.Equal(unknown.StatusCode, locked.StatusCode);
        Assert.Equal(unknown.Error!.Message, locked.Error!.Message);
    }

    [Fact]
    public async Task Access_token_carries_the_security_stamp()
    {
        await using var host = new TestHost();
        var user = await host.AddUserAsync(UserRole.Patient);

        var result = await host.Send(new Login.Command { Email = user.Email!, Password = "Password123" });

        var payload = System.Text.Json.JsonDocument.Parse(
            Microsoft.IdentityModel.Tokens.Base64UrlEncoder.DecodeBytes(result.Value!.Token.Split('.')[1]));
        var stamp = await host.Db(db => db.Users.Where(x => x.Id == user.Id).Select(x => x.SecurityStamp).SingleAsync());

        Assert.Equal(stamp, payload.RootElement.GetProperty(SecurityStampClaim.Type).GetString());
    }
}

public class AccessTokenValidatorTests
{
    private static Task<bool> IsValid(TestHost host, Guid userId, string? stamp) =>
        host.Run(sp => sp.GetRequiredService<IAccessTokenValidator>().IsValidAsync(userId, stamp));

    private static Task<string?> Stamp(TestHost host, Guid userId) =>
        host.Db(db => db.Users.Where(x => x.Id == userId).Select(x => x.SecurityStamp).SingleAsync());

    [Fact]
    public async Task Admin_password_reset_invalidates_existing_access_tokens_immediately()
    {
        await using var host = new TestHost();
        var user = await host.AddUserAsync(UserRole.Doctor);
        var oldStamp = await Stamp(host, user.Id);

        Assert.True(await IsValid(host, user.Id, oldStamp));

        var reset = await host.Send(new ResetUserPassword.Command { UserId = user.Id, Password = "NewTemp123" });

        Assert.True(reset.IsSuccess);
        Assert.False(await IsValid(host, user.Id, oldStamp));
        Assert.True(await IsValid(host, user.Id, await Stamp(host, user.Id)));
    }

    [Fact]
    public async Task Rejected_user_is_refused_even_with_a_matching_stamp()
    {
        await using var host = new TestHost();
        var admin = await host.AddUserAsync(UserRole.Admin);
        var hospital = await host.AddHospitalAsync();
        var user = await host.AddUserAsync(UserRole.Doctor, hospitalId: hospital.Id);
        var stamp = await Stamp(host, user.Id);

        Assert.True(await IsValid(host, user.Id, stamp));

        await host.Send(new UpdateUserStatus.Command
        {
            UserId = user.Id,
            Status = UserStatus.Rejected,
            ApprovedByUserId = admin.Id
        });

        Assert.False(await IsValid(host, user.Id, stamp));
    }

    [Fact]
    public async Task Token_without_a_stamp_or_for_a_deleted_user_is_refused()
    {
        await using var host = new TestHost();
        var user = await host.AddUserAsync(UserRole.Patient);

        Assert.False(await IsValid(host, user.Id, null));
        Assert.False(await IsValid(host, Guid.NewGuid(), "anything"));
    }

    [Fact]
    public async Task Failed_reset_keeps_the_old_password()
    {
        await using var host = new TestHost();
        var user = await host.AddUserAsync(UserRole.Doctor);

        // Passes the validator (8 chars) but Identity can still reject it; use
        // one that Identity rejects by making the user manager require digits.
        var result = await host.Run(async sp =>
        {
            var userManager = sp.GetRequiredService<UserManager<User>>();
            userManager.Options.Password.RequireDigit = true;

            var handler = new ResetUserPassword.CommandHandler(
                userManager,
                sp.GetRequiredService<IRefreshTokenService>());

            return await handler.Handle(
                new ResetUserPassword.Command { UserId = user.Id, Password = "nodigitshere" },
                CancellationToken.None);
        });

        Assert.False(result.IsSuccess);

        var login = await host.Send(new Login.Command { Email = user.Email!, Password = "Password123" });
        Assert.True(login.IsSuccess);
    }
}

public class TelemetryDuplicateTests
{
    [Fact]
    public async Task Redelivered_reading_is_stored_once()
    {
        await using var host = new TestHost();
        var hospital = await host.AddHospitalAsync();
        var patient = await host.AddUserAsync(UserRole.Patient, hospitalId: hospital.Id);
        var patientProfileId = await host.PatientProfileIdAsync(patient.Id);
        var device = await host.AddDeviceAsync(hospital.Id, patientProfileId);
        var topic = $"mqhealth/hospitals/{hospital.Id}/patients/{patientProfileId}/devices/{device.DeviceIdentifier}/metrics";
        var payload = new MqttHealthMetricPayload
        {
            MeasuredAtUtc = DateTime.UtcNow.AddMinutes(-1),
            HeartRateBpm = 72
        };

        var first = await host.Run(sp => sp.GetRequiredService<TelemetryIngestor>().IngestAsync(topic, payload, "{}"));
        var second = await host.Run(sp => sp.GetRequiredService<TelemetryIngestor>().IngestAsync(topic, payload, "{}"));

        Assert.Equal(TelemetryIngestResult.Saved, first);
        Assert.Equal(TelemetryIngestResult.Duplicate, second);
        Assert.Equal(1, await host.Db(db => db.PatientHealthMetrics.CountAsync(x => x.MedicalDeviceId == device.Id)));
    }
}
