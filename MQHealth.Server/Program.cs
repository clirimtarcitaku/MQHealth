using Microsoft.AspNetCore.Authentication.JwtBearer;
using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;
using Microsoft.IdentityModel.Tokens;
using MQHealth.Server.Application.Mapping;
using MQHealth.Server.Domain.Entities;
using MQHealth.Server.Features.Auth.Commands;
using MQHealth.Server.Infrastructure.Authentication;
using MQHealth.Server.Infrastructure.Authentication.Implementation;
using MQHealth.Server.Infrastructure.Persistance;
using System.Text;
using MQHealth.Server.Infrastructure.Mqtt;

var builder = WebApplication.CreateBuilder(args);

//react-cors-policy
const string ReactCorsPolicy = "ReactCorsPolicy";
builder.Services.AddCors(options =>
{
    options.AddPolicy(ReactCorsPolicy, policy =>
    {
        policy
            .WithOrigins("https://localhost:62744")
            .AllowAnyHeader()
            .AllowAnyMethod()
            .AllowCredentials();
    });
});

builder.Services.AddControllers();
builder.Services.AddEndpointsApiExplorer();
builder.Services.AddSwaggerGen();

// database
var connectionString = builder.Configuration.GetConnectionString("MQHealth");
builder.Services.AddDbContext<AppDbContext>(options =>
    options.UseNpgsql(connectionString));

//identity
builder.Services.AddIdentity<User, IdentityRole<Guid>>(options =>
{
    options.Password.RequireDigit = false;
    options.Password.RequireUppercase = false;
    options.Password.RequireLowercase = false;
    options.Password.RequireNonAlphanumeric = false;
    options.Password.RequiredLength = 8;
})
.AddEntityFrameworkStores<AppDbContext>()
.AddDefaultTokenProviders();

//jwt
var jwtSettings = builder.Configuration.GetSection("Jwt");
var key = Encoding.UTF8.GetBytes(jwtSettings["Key"]!);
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

            ValidIssuer = jwtSettings["Issuer"],
            ValidAudience = jwtSettings["Audience"],

            IssuerSigningKey =
                new SymmetricSecurityKey(key)
        };
});
builder.Services.AddScoped<IJwtService, JwtService>();
builder.Services.AddScoped<IRefreshTokenService, RefreshTokenService>();

//mediatr
builder.Services.AddMediatR(cfg =>
{
    cfg.RegisterServicesFromAssembly(
        typeof(Login).Assembly);
});

//mapper
builder.Services.AddAutoMapper(cfg =>
{
    cfg.AddProfile<HospitalMappingProfile>();
    cfg.AddProfile<MedicalDeviceMappingProfile>();
});

//mqtt
builder.Services.Configure<MqttOptions>(
    builder.Configuration.GetSection("Mqtt"));

builder.Services.AddHostedService<MqttTelemetryBackgroundService>();

var app = builder.Build();

app.UseDefaultFiles();
app.UseStaticFiles();

if (app.Environment.IsDevelopment())
{
    //    app.UseSwagger();
    //    app.UseSwaggerUI();
}

app.UseHttpsRedirection();

app.UseCors(ReactCorsPolicy);

app.UseAuthentication();
app.UseAuthorization();

app.MapControllers();

app.UseStaticFiles();

app.MapFallbackToFile("/index.html");

app.Run();
