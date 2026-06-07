namespace MQHealth.Server.Application.Responses;

public class UserApprovalResponse
{
    public bool Success { get; set; }
    public required string Message { get; set; }
}