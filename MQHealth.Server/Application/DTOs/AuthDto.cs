namespace MQHealth.Server.Application.DTOs;

public class AuthDto
{
    public required string Token { get; set; }
    public string? Role { get; set; }
}