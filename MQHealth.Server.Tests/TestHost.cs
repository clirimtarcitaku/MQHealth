using FluentValidation;
using MediatR;
using Microsoft.AspNetCore.DataProtection;
using Microsoft.AspNetCore.Identity;
using Microsoft.Data.Sqlite;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;
using MQHealth.Server.Application.Behaviors;
using MQHealth.Server.Application.Mapping;
using MQHealth.Server.Domain.Entities;
using MQHealth.Server.Domain.Enums;
using MQHealth.Server.Features.Auth.Commands;
using MQHealth.Server.Infrastructure.Authentication;
using MQHealth.Server.Infrastructure.Authentication.Implementation;
using MQHealth.Server.Infrastructure.Mqtt;
using MQHealth.Server.Infrastructure.Persistance;
using MQHealth.Server.Infrastructure.Realtime;

namespace MQHealth.Server.Tests;

/// <summary>
/// The application's real handlers, Identity and EF model running against a
/// private SQLite in-memory database (relational, so transactions and
/// ExecuteUpdate/ExecuteDelete behave like PostgreSQL).
/// </summary>
public sealed class TestHost : IAsyncDisposable
{
    private readonly SqliteConnection _connection;
    private readonly ServiceProvider _provider;

    /// <summary>Readings the ingestor queued for live delivery.</summary>
    public CapturingVitalsPublisher Vitals { get; } = new();

    public TestHost()
    {
        _connection = new SqliteConnection("DataSource=:memory:");
        _connection.Open();

        var configuration = new ConfigurationBuilder()
            .AddInMemoryCollection(new Dictionary<string, string?>
            {
                ["Jwt:Key"] = new string('k', 64),
                ["Jwt:Issuer"] = "test",
                ["Jwt:Audience"] = "test",
                ["Jwt:ExpireMinutes"] = "15",
                ["Jwt:RefreshTokenExpireDays"] = "14"
            })
            .Build();

        var services = new ServiceCollection();

        services.AddSingleton<IConfiguration>(configuration);
        services.AddLogging();
        services.AddDbContext<AppDbContext>(options => options.UseSqlite(_connection));

        services.AddIdentityCore<User>(options =>
            {
                options.Password.RequireDigit = false;
                options.Password.RequireUppercase = false;
                options.Password.RequireLowercase = false;
                options.Password.RequireNonAlphanumeric = false;
                options.Password.RequiredLength = 8;
            })
            .AddRoles<IdentityRole<Guid>>()
            .AddEntityFrameworkStores<AppDbContext>()
            .AddSignInManager()
            .AddDefaultTokenProviders();

        services.AddDataProtection();
        services.AddHttpContextAccessor();
        services.AddAuthentication();
        services.AddMemoryCache();
        services.AddScoped<IAccessTokenValidator, AccessTokenValidator>();

        services.AddScoped<IJwtService, JwtService>();
        services.AddScoped<IRefreshTokenService, RefreshTokenService>();
        services.AddSingleton(Vitals);
        services.AddSingleton<IVitalsPublisher>(Vitals);
        services.AddScoped<TelemetryIngestor>();

        services.AddMediatR(cfg => cfg.RegisterServicesFromAssembly(typeof(Login).Assembly));
        services.AddValidatorsFromAssembly(typeof(Login).Assembly);
        services.AddTransient(typeof(IPipelineBehavior<,>), typeof(AuditBehavior<,>));
        services.AddTransient(typeof(IPipelineBehavior<,>), typeof(ValidationBehavior<,>));

        services.AddAutoMapper(cfg =>
        {
            cfg.AddProfile<HospitalMappingProfile>();
            cfg.AddProfile<MedicalDeviceMappingProfile>();
        });

        _provider = services.BuildServiceProvider();

        using var scope = _provider.CreateScope();
        scope.ServiceProvider.GetRequiredService<AppDbContext>().Database.EnsureCreated();

        // Same roles DbSeeder creates at startup.
        var roleManager = scope.ServiceProvider.GetRequiredService<RoleManager<IdentityRole<Guid>>>();
        foreach (var roleName in Enum.GetNames<UserRole>())
        {
            roleManager.CreateAsync(new IdentityRole<Guid>(roleName)).GetAwaiter().GetResult();
        }
    }

    /// <summary>A fresh DI scope (and DbContext), like one HTTP request.</summary>
    public AsyncServiceScope Scope() => _provider.CreateAsyncScope();

    public async Task<T> Run<T>(Func<IServiceProvider, Task<T>> action)
    {
        await using var scope = Scope();
        return await action(scope.ServiceProvider);
    }

    public Task<TResponse> Send<TResponse>(IRequest<TResponse> request) =>
        Run(sp => sp.GetRequiredService<IMediator>().Send(request));

    public Task Db(Func<AppDbContext, Task> action) =>
        Run(async sp =>
        {
            await action(sp.GetRequiredService<AppDbContext>());
            return true;
        });

    public Task<T> Db<T>(Func<AppDbContext, Task<T>> action) =>
        Run(sp => action(sp.GetRequiredService<AppDbContext>()));

    // ---- Seed helpers ----------------------------------------------------

    public Task<Hospital> AddHospitalAsync(bool isActive = true) =>
        Db(async db =>
        {
            var hospital = new Hospital
            {
                Id = Guid.NewGuid(),
                Name = "Hospital " + Guid.NewGuid().ToString("N")[..6],
                Code = Guid.NewGuid().ToString("N")[..8],
                IsActive = isActive
            };

            db.Hospitals.Add(hospital);
            await db.SaveChangesAsync();
            return hospital;
        });

    public Task<User> AddUserAsync(
        UserRole role,
        UserStatus status = UserStatus.Approved,
        Guid? hospitalId = null,
        string? password = "Password123",
        bool mustChangePassword = false) =>
        Run(async sp =>
        {
            var userManager = sp.GetRequiredService<UserManager<User>>();
            var db = sp.GetRequiredService<AppDbContext>();
            var email = $"{Guid.NewGuid():N}@test.local";

            var user = new User
            {
                FirstName = "Test",
                LastName = role.ToString(),
                Email = email,
                UserName = email,
                Role = role,
                Status = status,
                MustChangePassword = mustChangePassword
            };

            var result = password == null
                ? await userManager.CreateAsync(user)
                : await userManager.CreateAsync(user, password);

            Assert.True(result.Succeeded, string.Join(" ", result.Errors.Select(e => e.Description)));

            if (hospitalId.HasValue)
            {
                db.UserHospitalMemberships.Add(new UserHospitalMembership
                {
                    Id = Guid.NewGuid(),
                    UserId = user.Id,
                    HospitalId = hospitalId.Value,
                    IsPrimary = true
                });
            }

            if (role == UserRole.Patient)
            {
                db.PatientProfiles.Add(new PatientProfile { Id = Guid.NewGuid(), UserId = user.Id });
            }

            if (role == UserRole.Doctor)
            {
                db.DoctorProfiles.Add(new DoctorProfile { Id = Guid.NewGuid(), UserId = user.Id });
            }

            await db.SaveChangesAsync();
            return user;
        });

    public Task<Guid> PatientProfileIdAsync(Guid userId) =>
        Db(db => db.PatientProfiles.Where(x => x.UserId == userId).Select(x => x.Id).SingleAsync());

    public Task<MedicalDevice> AddDeviceAsync(Guid hospitalId, Guid? patientProfileId, bool isActive = true) =>
        Db(async db =>
        {
            var device = new MedicalDevice
            {
                Id = Guid.NewGuid(),
                HospitalId = hospitalId,
                PatientProfileId = patientProfileId,
                DeviceIdentifier = "dev-" + Guid.NewGuid().ToString("N")[..8],
                DeviceType = default,
                IsActive = isActive
            };

            db.MedicalDevices.Add(device);
            await db.SaveChangesAsync();
            return device;
        });

    public async ValueTask DisposeAsync()
    {
        await _provider.DisposeAsync();
        await _connection.DisposeAsync();
    }
}

public sealed class CapturingVitalsPublisher : IVitalsPublisher
{
    public List<VitalsReading> Published { get; } = [];

    public void Publish(VitalsReading reading) => Published.Add(reading);
}
