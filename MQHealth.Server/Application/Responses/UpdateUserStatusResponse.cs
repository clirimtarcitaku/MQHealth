namespace MQHealth.Server.Application.Responses;

public class UpdateUserStatusResponse
{
    public bool Success { get; set; }
    public required string Message { get; set; }
}