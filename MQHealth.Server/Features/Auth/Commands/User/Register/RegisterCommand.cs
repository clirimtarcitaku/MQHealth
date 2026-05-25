using MediatR;
using MQHealth.Server.Application.Responses;
using MQHealth.Server.Domain.Enums;

namespace MQHealth.Server.Features.Auth.Commands.User.Register;

public class RegisterCommand : IRequest<AuthResponse>
{
    public required string FirstName { get; set; }
    public required string LastName { get; set; }
    public required string Email { get; set; }
    public required string Password { get; set; }
    public required UserRole Role { get; set; }
}
