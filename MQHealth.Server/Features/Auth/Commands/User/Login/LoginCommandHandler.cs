using MediatR;
using Microsoft.AspNetCore.Identity;
using MQHealth.Server.Application.Responses;
using MQHealth.Server.Domain.Enums;
using MQHealth.Server.Infrastructure.Authentication;

namespace MQHealth.Server.Features.Auth.Commands.User.Login;

public class LoginCommandHandler(
    UserManager<MQHealth.Server.Domain.Entities.User> userManager,
    SignInManager<MQHealth.Server.Domain.Entities.User> signInManager,
    IJwtService jwtService)
    : IRequestHandler<LoginCommand, AuthResponse>
{
    private readonly UserManager<MQHealth.Server.Domain.Entities.User> _userManager = userManager;

    private readonly SignInManager<MQHealth.Server.Domain.Entities.User> _signInManager =
        signInManager;

    private readonly IJwtService _jwtService = jwtService;

    public async Task<AuthResponse> Handle(
        LoginCommand request,
        CancellationToken cancellationToken)
    {
        var user =
            await _userManager.FindByEmailAsync(request.Email);

        if (user == null)
        {
            return new AuthResponse
            {
                Success = false,
                Message = "Invalid credentials"
            };
        }

        if (user.Rejected)
        {
            return new AuthResponse
            {
                Success = false,
                Message =
                    "Your not allowed to access the system"
            };
        }

        if (!user.IsApproved)
        {
            return new AuthResponse
            {
                Success = false,
                Message =
                    "Your account is pending admin approval"
            };
        }

        var passwordValid =
            await _signInManager.CheckPasswordSignInAsync(
                user,
                request.Password,
                false);

        if (!passwordValid.Succeeded)
        {
            return new AuthResponse
            {
                Success = false,
                Message = "Invalid credentials"
            };
        }

        var roles =
            await _userManager.GetRolesAsync(user);

        var token = _jwtService.GenerateTokenAsync(user, roles);

        return new AuthResponse
        {
            Success = true,
            Message = "Login successful",
            Token = token,
            Role = roles?.FirstOrDefault()?.ToString()
        };
    }
}
