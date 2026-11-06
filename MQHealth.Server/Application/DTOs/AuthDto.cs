using System.Text.Json.Serialization;

namespace MQHealth.Server.Application.DTOs;

public class AuthDto
{
    public required string Token { get; set; }
    public string? Role { get; set; }
    public bool MustChangePassword { get; set; }

    [JsonIgnore]
    public string? RefreshToken { get; set; }
}