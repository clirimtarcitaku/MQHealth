namespace MQHealth.Server.Application.Requests;

public class UserRegisterRequest
{
    public required string FirstName { get; set; }
    public required string LastName { get; set; } 
    public required string Email { get; set; } 
    public string? PhoneNumber { get; set; }
    public required string Password { get; set; }
}
