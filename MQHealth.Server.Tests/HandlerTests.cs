using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;
using MQHealth.Server.Application.Common;
using MQHealth.Server.Domain.Entities;
using MQHealth.Server.Domain.Enums;
using MQHealth.Server.Features.Auth.Commands;
using MQHealth.Server.Features.Hospitals.Commands;
using MQHealth.Server.Features.Profile.Commands;
using MQHealth.Server.Features.Rooms.Commands;
using MQHealth.Server.Features.Users.Commands;
using MQHealth.Server.Infrastructure.Authentication;

namespace MQHealth.Server.Tests;

public class ValidationTests
{
    [Fact]
    public async Task Invalid_request_is_rejected_with_422_before_the_handler_runs()
    {
        await using var host = new TestHost();

        var result = await host.Send(new Login.Command { Email = "not-an-email", Password = "" });

        Assert.False(result.IsSuccess);
        Assert.Equal(422, result.StatusCode);
        Assert.Contains("Invalid email format.", result.Error!.Errors);
        Assert.Contains("Password is required.", result.Error.Errors);
    }

    [Fact]
    public async Task Admin_role_cannot_be_created_through_create_user()
    {
        await using var host = new TestHost();
        var hospital = await host.AddHospitalAsync();

        var result = await host.Send(new CreateUser.Command
        {
            FirstName = "Eve",
            LastName = "Admin",
            Email = "eve@test.local",
            Password = "Password123",
            Role = UserRole.Admin,
            HospitalId = hospital.Id
        });

        Assert.Equal(422, result.StatusCode);
        Assert.False(await host.Db(db => db.Users.AnyAsync(x => x.Email == "eve@test.local")));
    }
}

public class RoomTests
{
    [Fact]
    public async Task Updating_room_details_keeps_the_assigned_patient()
    {
        await using var host = new TestHost();
        var hospital = await host.AddHospitalAsync();
        var patient = await host.AddUserAsync(UserRole.Patient, hospitalId: hospital.Id);
        var patientProfileId = await host.PatientProfileIdAsync(patient.Id);

        var created = await host.Send(new CreateRoom.Command
        {
            HospitalId = hospital.Id,
            RoomNumber = "101",
            Capacity = 1,
            PatientProfileId = patientProfileId
        });
        Assert.True(created.IsSuccess, created.Error?.Message);

        var updated = await host.Send(new UpdateRoom.Command
        {
            HospitalId = hospital.Id,
            RoomId = created.Value!.Id,
            RoomNumber = "101",
            Department = "Cardiology",
            Capacity = 2,
            PatientProfileId = patientProfileId
        });

        Assert.True(updated.IsSuccess, updated.Error?.Message);
        Assert.Equal(patientProfileId, updated.Value!.PatientProfileId);
    }

    [Fact]
    public async Task Room_cannot_be_given_a_patient_from_another_hospital()
    {
        await using var host = new TestHost();
        var hospital = await host.AddHospitalAsync();
        var otherHospital = await host.AddHospitalAsync();
        var patient = await host.AddUserAsync(UserRole.Patient, hospitalId: otherHospital.Id);

        var result = await host.Send(new CreateRoom.Command
        {
            HospitalId = hospital.Id,
            RoomNumber = "102",
            Capacity = 1,
            PatientProfileId = await host.PatientProfileIdAsync(patient.Id)
        });

        Assert.Equal(404, result.StatusCode);
    }
}

public class DeleteTests
{
    [Fact]
    public async Task User_with_clinical_data_is_not_deleted()
    {
        await using var host = new TestHost();
        var admin = await host.AddUserAsync(UserRole.Admin);
        var hospital = await host.AddHospitalAsync();
        var patient = await host.AddUserAsync(UserRole.Patient, hospitalId: hospital.Id);
        await host.AddDeviceAsync(hospital.Id, await host.PatientProfileIdAsync(patient.Id));

        var result = await host.Send(new DeleteUser.Command { Id = patient.Id, CurrentUserId = admin.Id });

        Assert.Equal(409, result.StatusCode);
        Assert.True(await host.Db(db => db.Users.AnyAsync(x => x.Id == patient.Id)));
    }

    [Fact]
    public async Task User_with_membership_and_sessions_is_deleted_cleanly()
    {
        await using var host = new TestHost();
        var admin = await host.AddUserAsync(UserRole.Admin);
        var hospital = await host.AddHospitalAsync();
        var doctor = await host.AddUserAsync(UserRole.Doctor, hospitalId: hospital.Id);
        await host.Run(sp => sp.GetRequiredService<IRefreshTokenService>()
            .GenerateAsync(doctor));

        var result = await host.Send(new DeleteUser.Command { Id = doctor.Id, CurrentUserId = admin.Id });

        Assert.True(result.IsSuccess, result.Error?.Message);
        Assert.False(await host.Db(db => db.Users.AnyAsync(x => x.Id == doctor.Id)));
        Assert.False(await host.Db(db => db.RefreshTokens.AnyAsync(x => x.UserId == doctor.Id)));
    }

    [Fact]
    public async Task Admin_cannot_delete_themselves()
    {
        await using var host = new TestHost();
        var admin = await host.AddUserAsync(UserRole.Admin);

        var result = await host.Send(new DeleteUser.Command { Id = admin.Id, CurrentUserId = admin.Id });

        Assert.Equal(403, result.StatusCode);
    }

    [Fact]
    public async Task Hospital_with_devices_is_deactivated_instead_of_failing()
    {
        await using var host = new TestHost();
        var hospital = await host.AddHospitalAsync();
        await host.AddDeviceAsync(hospital.Id, patientProfileId: null);

        var result = await host.Send(new DeleteHospital.Command { Id = hospital.Id });

        Assert.True(result.IsSuccess, result.Error?.Message);
        Assert.Contains("deactivated", result.Value!.Message);
        var stored = await host.Db(db => db.Hospitals.SingleAsync(x => x.Id == hospital.Id));
        Assert.False(stored.IsActive);
    }

    [Fact]
    public async Task Hospital_without_relations_is_deleted()
    {
        await using var host = new TestHost();
        var hospital = await host.AddHospitalAsync();

        var result = await host.Send(new DeleteHospital.Command { Id = hospital.Id });

        Assert.True(result.IsSuccess);
        Assert.False(await host.Db(db => db.Hospitals.AnyAsync(x => x.Id == hospital.Id)));
    }
}

public class PasswordTests
{
    [Fact]
    public async Task Changing_the_temporary_password_clears_the_flag_and_ends_other_sessions()
    {
        await using var host = new TestHost();
        var user = await host.AddUserAsync(UserRole.Doctor, password: "Temporary1", mustChangePassword: true);
        var oldToken = await host.Run(sp => sp.GetRequiredService<IRefreshTokenService>()
            .GenerateAsync(user));

        var result = await host.Send(new ChangePassword.Command
        {
            CurrentUserId = user.Id,
            CurrentPassword = "Temporary1",
            NewPassword = "MyOwnPassword1",
            ConfirmPassword = "MyOwnPassword1"
        });

        Assert.True(result.IsSuccess, result.Error?.Message);
        Assert.False(result.Value!.MustChangePassword);
        Assert.False(string.IsNullOrEmpty(result.Value.RefreshToken));

        var stored = await host.Db(db => db.Users.SingleAsync(x => x.Id == user.Id));
        Assert.False(stored.MustChangePassword);

        var oldRotation = await host.Run(sp => sp.GetRequiredService<IRefreshTokenService>()
            .ValidateAndRotateAsync(oldToken));
        Assert.False(oldRotation.Succeeded);
    }

    [Fact]
    public async Task Reset_password_sets_a_temporary_password_for_a_user_without_one()
    {
        await using var host = new TestHost();
        var user = await host.AddUserAsync(UserRole.Patient, password: null);

        var result = await host.Send(new ResetUserPassword.Command { UserId = user.Id, Password = "Temporary1" });

        Assert.True(result.IsSuccess, result.Error?.Message);
        var stored = await host.Db(db => db.Users.SingleAsync(x => x.Id == user.Id));
        Assert.True(stored.MustChangePassword);
        Assert.NotNull(stored.PasswordHash);
    }
}

public class DateTimeUtcTests
{
    [Fact]
    public void Local_times_are_converted_not_relabelled()
    {
        var utc = new DateTime(2026, 10, 27, 8, 0, 0, DateTimeKind.Utc);
        var local = utc.ToLocalTime();

        Assert.Equal(utc, DateTimeUtc.ToUtc(local));
        Assert.Equal(DateTimeKind.Utc, DateTimeUtc.ToUtc(local).Kind);
    }

    [Fact]
    public void Unspecified_times_are_treated_as_utc()
    {
        var unspecified = new DateTime(2026, 10, 27, 8, 0, 0, DateTimeKind.Unspecified);

        var result = DateTimeUtc.ToUtc(unspecified);

        Assert.Equal(DateTimeKind.Utc, result.Kind);
        Assert.Equal(8, result.Hour);
    }
}
