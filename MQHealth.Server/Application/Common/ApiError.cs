namespace MQHealth.Server.Application.Common;

public class ApiError
{
    public int Code { get; set; }
    public required string Message { get; set; }
    public List<string> Errors { get; set; } = [];
}