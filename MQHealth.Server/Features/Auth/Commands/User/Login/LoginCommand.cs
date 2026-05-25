using MediatR;
using MQHealth.Server.Application.Responses;

namespace MQHealth.Server.Features.Auth.Commands.User.Login;

public class LoginCommand : IRequest<AuthResponse>
{
    public required string Email { get; set; }
    public required string Password { get; set; }
}
