namespace MQHealth.Server.Application.Responses;

public class AuthResponse
{
    public bool Success { get; set; }
    public string Message { get; set; } = "";
    public string? Token { get; set; }
    public string? Role { get; set; }
}
