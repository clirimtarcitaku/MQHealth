using Microsoft.AspNetCore.Identity;
using MQHealth.Server.Application.DTOs;
using MQHealth.Server.Domain.Entities;
using MQHealth.Server.Infrastructure.Authentication;

namespace MQHealth.Server.Features.Auth;

public static class AuthResultFactory
{
    public static async Task<AuthDto> BuildAsync(
        UserManager<User> userManager,
        IJwtService jwtService,
        IRefreshTokenService refreshTokenService,
        User user)
    {
        var roleName = user.Role.ToString();

        var roles =
            (await userManager.GetRolesAsync(user)).ToList();

        if (!roles.Contains(roleName))
        {
            roles.Add(roleName);
        }

        var token =
            jwtService.GenerateTokenAsync(user, roles);

        var refreshToken =
            await refreshTokenService.GenerateAsync(user);

        return new AuthDto
        {
            Token = token,
            Role = roleName,
            RefreshToken = refreshToken
        };
    }
}
