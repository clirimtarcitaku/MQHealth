using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;
using MQHealth.Server.Domain.Entities;
using MQHealth.Server.Domain.Enums;

namespace MQHealth.Server.Infrastructure.Persistance;

/// <summary>
/// Makes sure the Identity roles exist and, when Seed:AdminEmail and
/// Seed:AdminPassword are configured, that at least one admin account exists.
/// </summary>
public static class DbSeeder
{
    public static async Task SeedAsync(IServiceProvider services)
    {
        await using var scope = services.CreateAsyncScope();

        var logger = scope.ServiceProvider
            .GetRequiredService<ILoggerFactory>()
            .CreateLogger(nameof(DbSeeder));

        try
        {
            var roleManager = scope.ServiceProvider
                .GetRequiredService<RoleManager<IdentityRole<Guid>>>();

            foreach (var roleName in Enum.GetNames<UserRole>())
            {
                if (!await roleManager.RoleExistsAsync(roleName))
                {
                    await roleManager.CreateAsync(new IdentityRole<Guid>(roleName));
                }
            }

            await SeedAdminAsync(scope.ServiceProvider, logger);
        }
        catch (Exception ex)
        {
            logger.LogError(ex, "Database seeding failed.");
        }
    }

    private static async Task SeedAdminAsync(IServiceProvider services, ILogger logger)
    {
        var configuration = services.GetRequiredService<IConfiguration>();
        var email = configuration["Seed:AdminEmail"];
        var password = configuration["Seed:AdminPassword"];

        if (string.IsNullOrWhiteSpace(email) || string.IsNullOrWhiteSpace(password))
        {
            return;
        }

        var dbContext = services.GetRequiredService<AppDbContext>();

        if (await dbContext.Users.AnyAsync(x => x.Role == UserRole.Admin))
        {
            return;
        }

        var userManager = services.GetRequiredService<UserManager<User>>();
        var now = DateTime.UtcNow;

        var admin = new User
        {
            FirstName = "System",
            LastName = "Admin",
            Email = email,
            UserName = email,
            Role = UserRole.Admin,
            Status = UserStatus.Approved,
            MustChangePassword = true,
            CreatedAt = now,
            UpdatedAt = now
        };

        var result = await userManager.CreateAsync(admin, password);

        if (!result.Succeeded)
        {
            logger.LogError(
                "Could not seed admin: {Errors}",
                string.Join(" ", result.Errors.Select(x => x.Description)));
            return;
        }

        await userManager.AddToRoleAsync(admin, nameof(UserRole.Admin));
        logger.LogInformation("Seeded admin account {Email}.", email);
    }
}
