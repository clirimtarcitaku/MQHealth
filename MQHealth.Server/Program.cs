using System.IO.Compression;
using System.Net;
using System.Security.Claims;
using System.Text;
using System.Threading.RateLimiting;
using FluentValidation;
using MediatR;
using Microsoft.AspNetCore.Authentication.JwtBearer;
using Microsoft.AspNetCore.HttpOverrides;
using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.ResponseCompression;
using Microsoft.EntityFrameworkCore;
using Microsoft.IdentityModel.Tokens;
using MQHealth.Server.Api.Controllers;
using MQHealth.Server.Api.Filters;
using MQHealth.Server.Api.Middleware;
using MQHealth.Server.Application.Behaviors;
using MQHealth.Server.Application.Common;
using MQHealth.Server.Application.Mapping;
using MQHealth.Server.Domain.Entities;
using MQHealth.Server.Features.Auth.Commands;
using MQHealth.Server.Infrastructure.Authentication;
using MQHealth.Server.Infrastructure.Authentication.Implementation;
using MQHealth.Server.Infrastructure.Health;
using MQHealth.Server.Infrastructure.Mqtt;
using MQHealth.Server.Infrastructure.Persistance;
using MQHealth.Server.Infrastructure.Realtime;
using MQHealth.Server.Infrastructure.Storage;

var builder = WebApplication.CreateBuilder(args);

//react-cors-policy (only needed when the client is not served through the Vite proxy)
const string ReactCorsPolicy = "ReactCorsPolicy";
var corsOrigins =
    builder.Configuration.GetSection("Cors:Origins").Get<string[]>()
    ?? ["https://localhost:62744"];

builder.Services.AddCors(options =>
{
    options.AddPolicy(ReactCorsPolicy, policy =>
    {
        policy
            .WithOrigins(corsOrigins)
            .AllowAnyHeader()
            .AllowAnyMethod()
            .AllowCredentials();
    });
});

// Behind a reverse proxy the client IP (used by the rate limiter) and scheme
// come from X-Forwarded-* headers. Only proxies listed here are trusted;
// loopback is trusted by default.
builder.Services.Configure<ForwardedHeadersOptions>(options =>
{
    options.ForwardedHeaders =
        ForwardedHeaders.XForwardedFor | ForwardedHeaders.XForwardedProto;

    foreach (var proxy in builder.Configuration.GetSection("ForwardedHeaders:KnownProxies").Get<string[]>() ?? [])
    {
        if (IPAddress.TryParse(proxy, out var address))
        {
            options.KnownProxies.Add(address);
        }
    }
});

builder.Services.AddControllers(options =>
{
    options.Filters.Add<PasswordChangeRequiredFilter>();
});
builder.Services.AddEndpointsApiExplorer();
builder.Services.AddSwaggerGen();

builder.Services.AddExceptionHandler<GlobalExceptionHandler>();
builder.Services.AddProblemDetails();

builder.Services.AddResponseCompression(options =>
{
    options.EnableForHttps = true;
    options.Providers.Add<BrotliCompressionProvider>();
    options.Providers.Add<GzipCompressionProvider>();
});
builder.Services.Configure<BrotliCompressionProviderOptions>(options =>
    options.Level = CompressionLevel.Fastest);
builder.Services.Configure<GzipCompressionProviderOptions>(options =>
    options.Level = CompressionLevel.Fastest);

builder.Services.AddRateLimiter(options =>
{
    options.RejectionStatusCode = StatusCodes.Status429TooManyRequests;

    options.AddPolicy(AuthController.AuthRateLimitPolicy, httpContext =>
        RateLimitPartition.GetFixedWindowLimiter(
            httpContext.Connection.RemoteIpAddress?.ToString() ?? "unknown",
            _ => new FixedWindowRateLimiterOptions
            {
                PermitLimit = 20,
                Window = TimeSpan.FromMinutes(1),
                QueueLimit = 0
            }));

    options.OnRejected = async (context, cancellationToken) =>
    {
        await context.HttpContext.Response.WriteAsJsonAsync(
            Result<object>.Failure(
                ApiErrorCode.TooManyRequests,
                "Too many requests. Please wait a moment and try again."),
            cancellationToken);
    };
});

// database
var connectionString = builder.Configuration.GetConnectionString("MQHealth");
builder.Services.AddDbContextPool<AppDbContext>(options =>
    options.UseNpgsql(connectionString));

//identity
builder.Services.AddIdentity<User, IdentityRole<Guid>>(options =>
{
    options.Password.RequireDigit = false;
    options.Password.RequireUppercase = false;
    options.Password.RequireLowercase = false;
    options.Password.RequireNonAlphanumeric = false;
    options.Password.RequiredLength = 8;

    options.Lockout.AllowedForNewUsers = true;
    options.Lockout.MaxFailedAccessAttempts = 5;
    options.Lockout.DefaultLockoutTimeSpan = TimeSpan.FromMinutes(15);
})
.AddEntityFrameworkStores<AppDbContext>()
.AddDefaultTokenProviders();

//jwt
var jwtSettings = builder.Configuration.GetSection("Jwt");
var jwtKey = jwtSettings["Key"];

if (string.IsNullOrWhiteSpace(jwtKey) || jwtKey.Length < 32)
{
    throw new InvalidOperationException(
        "Jwt:Key is missing or too short. Set it with: dotnet user-secrets set \"Jwt:Key\" \"<64+ random characters>\"");
}

var key = Encoding.UTF8.GetBytes(jwtKey);
builder.Services.AddAuthentication(options =>
{
    options.DefaultAuthenticateScheme =
        JwtBearerDefaults.AuthenticationScheme;

    options.DefaultChallengeScheme =
        JwtBearerDefaults.AuthenticationScheme;
})
.AddJwtBearer(options =>
{
    options.TokenValidationParameters =
        new TokenValidationParameters
        {
            ValidateIssuer = true,
            ValidateAudience = true,
            ValidateLifetime = true,
            ValidateIssuerSigningKey = true,
            ClockSkew = TimeSpan.FromSeconds(30),

            ValidIssuer = jwtSettings["Issuer"],
            ValidAudience = jwtSettings["Audience"],

            IssuerSigningKey =
                new SymmetricSecurityKey(key)
        };

    // A valid signature is not enough: the user must still be approved and
    // the token must carry their current security stamp.
    options.Events = new JwtBearerEvents
    {
        // Browsers cannot set headers on WebSocket requests, so the SignalR
        // client sends the access token in the query string, for the hub only.
        OnMessageReceived = context =>
        {
            var accessToken = context.Request.Query["access_token"];

            if (!string.IsNullOrEmpty(accessToken) &&
                context.HttpContext.Request.Path.StartsWithSegments(VitalsHub.Path))
            {
                context.Token = accessToken;
            }

            return Task.CompletedTask;
        },

        OnTokenValidated = async context =>
        {
            var principal = context.Principal;

            if (!Guid.TryParse(principal?.FindFirstValue(ClaimTypes.NameIdentifier), out var userId))
            {
                context.Fail("Invalid token.");
                return;
            }

            var validator = context.HttpContext.RequestServices
                .GetRequiredService<IAccessTokenValidator>();

            var isValid = await validator.IsValidAsync(
                userId,
                principal!.FindFirstValue(SecurityStampClaim.Type),
                context.HttpContext.RequestAborted);

            if (!isValid)
            {
                context.Fail("Session is no longer valid.");
            }
        }
    };
});
builder.Services.AddMemoryCache();
builder.Services.AddScoped<IAccessTokenValidator, AccessTokenValidator>();
builder.Services.AddScoped<IJwtService, JwtService>();
builder.Services.AddScoped<IRefreshTokenService, RefreshTokenService>();
builder.Services.AddHostedService<RefreshTokenCleanupService>();

//mediatr + validation
builder.Services.AddMediatR(cfg =>
{
    cfg.RegisterServicesFromAssembly(
        typeof(Login).Assembly);
});
builder.Services.AddValidatorsFromAssembly(typeof(Login).Assembly);
// Audit wraps validation, so rejected requests are recorded too.
builder.Services.AddHttpContextAccessor();
builder.Services.AddTransient(
    typeof(IPipelineBehavior<,>),
    typeof(AuditBehavior<,>));
builder.Services.AddTransient(
    typeof(IPipelineBehavior<,>),
    typeof(ValidationBehavior<,>));

//mapper
builder.Services.AddAutoMapper(cfg =>
{
    cfg.AddProfile<HospitalMappingProfile>();
    cfg.AddProfile<MedicalDeviceMappingProfile>();
});

//mqtt
builder.Services.Configure<MqttOptions>(
    builder.Configuration.GetSection("Mqtt"));

builder.Services.AddScoped<ProfilePictureStorage>();

builder.Services.AddSignalR();
builder.Services.AddSingleton<VitalsBroadcaster>();
builder.Services.AddSingleton<IVitalsPublisher>(sp => sp.GetRequiredService<VitalsBroadcaster>());
builder.Services.AddHostedService(sp => sp.GetRequiredService<VitalsBroadcaster>());

builder.Services.AddScoped<TelemetryIngestor>();
builder.Services.AddSingleton<MqttTelemetryBackgroundService>();
builder.Services.AddHostedService(sp => sp.GetRequiredService<MqttTelemetryBackgroundService>());

builder.Services.AddHealthChecks()
    .AddCheck<DatabaseHealthCheck>("database")
    .AddCheck<MqttHealthCheck>("mqtt");

var app = builder.Build();

await DbSeeder.SeedAsync(app.Services);

app.UseForwardedHeaders();
app.UseExceptionHandler();
app.UseMiddleware<SecurityHeadersMiddleware>();
app.UseResponseCompression();

app.UseDefaultFiles();
app.UseStaticFiles();

if (app.Environment.IsDevelopment())
{
    app.UseSwagger();
    app.UseSwaggerUI();
}

if (!app.Environment.IsDevelopment())
{
    // In development the Vite dev server proxies /api over plain HTTP.
    app.UseHsts();
    app.UseHttpsRedirection();
}

app.UseCors(ReactCorsPolicy);

app.UseRateLimiter();

app.UseAuthentication();
app.UseAuthorization();

app.MapControllers();
app.MapHealthChecks("/health");
app.MapHub<VitalsHub>(VitalsHub.Path);

app.MapFallbackToFile("/index.html");

app.Run();
