using MQHealth.Server.Application.DTOs;

namespace MQHealth.Server.Application.Responses;

public class ProfileResponse
{
    public bool Success { get; set; }
    public required string Message { get; set; }
    public ProfileDto? Profile { get; set; }
}