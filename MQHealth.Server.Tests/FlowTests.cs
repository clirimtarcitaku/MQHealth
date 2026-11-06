using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;
using MQHealth.Server.Domain.Entities;
using MQHealth.Server.Domain.Enums;
using MQHealth.Server.Features.Auth.Commands;
using MQHealth.Server.Features.Hospitals.Commands;
using MQHealth.Server.Features.Users.Commands;
using MQHealth.Server.Features.Users.Queries;

namespace MQHealth.Server.Tests;

public class CreateUserFlowTests
{
    [Theory]
    [InlineData(UserRole.Doctor)]
    [InlineData(UserRole.Patient)]
    public async Task Created_user_is_active_with_role_profile_and_approved_membership(UserRole role)
    {
        await using var host = new TestHost();
        var admin = await host.AddUserAsync(UserRole.Admin);
        var hospital = await host.AddHospitalAsync();
        var email = $"{Guid.NewGuid():N}@test.local";

        var result = await host.Send(new CreateUser.Command
        {
            FirstName = "New",
            LastName = "User",
            Email = email,
            Password = "Initial123",
            Role = role,
            HospitalId = hospital.Id,
            CreatedByUserId = admin.Id
        });

        Assert.True(result.IsSuccess);

        var user = await host.Db(db => db.Users.SingleAsync(x => x.Email == email));
        Assert.Equal(UserStatus.Approved, user.Status);
        Assert.True(user.MustChangePassword);

        var roles = await host.Run(sp => sp.GetRequiredService<UserManager<User>>().GetRolesAsync(user));
        Assert.Contains(role.ToString(), roles);

        var membership = await host.Db(db => db.UserHospitalMemberships.SingleAsync(x => x.UserId == user.Id));
        Assert.NotNull(membership.ApprovedAt);
        Assert.Equal(admin.Id, membership.ApprovedByUserId);

        var hasProfile = role == UserRole.Doctor
            ? await host.Db(db => db.DoctorProfiles.AnyAsync(x => x.UserId == user.Id))
            : await host.Db(db => db.PatientProfiles.AnyAsync(x => x.UserId == user.Id));
        Assert.True(hasProfile);

        // The admin-chosen password works straight away, with the forced change.
        var login = await host.Send(new Login.Command { Email = email, Password = "Initial123" });
        Assert.True(login.IsSuccess);
        Assert.True(login.Value!.MustChangePassword);
    }

    [Fact]
    public async Task User_list_reports_the_total_count()
    {
        await using var host = new TestHost();

        for (var i = 0; i < 3; i++)
        {
            await host.AddUserAsync(UserRole.Patient);
        }

        var page = await host.Send(new GetAllUsers.Query { PageIndex = 0, PageSize = 2 });

        Assert.Equal(2, page.Value!.Items.Count);
        Assert.Equal(3, page.Value.TotalCount);
        Assert.True(page.Value.HasNextPage);
    }
}

public class AuditTests
{
    [Fact]
    public async Task Sensitive_requests_are_audited_with_their_outcome()
    {
        await using var host = new TestHost();
        var user = await host.AddUserAsync(UserRole.Doctor);

        await host.Send(new ResetUserPassword.Command { UserId = user.Id, Password = "NewTemp123" });
        await host.Send(new ResetUserPassword.Command { UserId = Guid.NewGuid(), Password = "NewTemp123" });

        var entries = await host.Db(db => db.AuditLogs.OrderBy(x => x.OccurredAt).ToListAsync());

        Assert.Equal(2, entries.Count);
        Assert.All(entries, x => Assert.Equal(nameof(ResetUserPassword), x.Action));
        Assert.True(entries[0].Succeeded);
        Assert.Equal(user.Id, entries[0].TargetId);
        Assert.False(entries[1].Succeeded);
        Assert.Equal(404, entries[1].StatusCode);
    }

    [Fact]
    public async Task Rejected_validation_is_audited_and_ordinary_requests_are_not()
    {
        await using var host = new TestHost();

        await host.Send(new ResetUserPassword.Command { UserId = Guid.Empty, Password = "short" });
        await host.Send(new Login.Command { Email = "nobody@test.local", Password = "Password123" });
        await host.Send(new DeleteHospital.Command { Id = Guid.NewGuid() });

        var actions = await host.Db(db => db.AuditLogs.Select(x => new { x.Action, x.StatusCode }).ToListAsync());

        Assert.Contains(actions, x => x.Action == nameof(ResetUserPassword) && x.StatusCode == 422);
        Assert.Contains(actions, x => x.Action == nameof(DeleteHospital));
        Assert.DoesNotContain(actions, x => x.Action == nameof(Login));
    }
}
