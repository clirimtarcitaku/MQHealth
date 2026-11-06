using Microsoft.AspNetCore.Identity;
using MQHealth.Server.Application.DTOs;
using MQHealth.Server.Domain.Entities;
using MQHealth.Server.Infrastructure.Authentication;

namespace MQHealth.Server.Features.Auth;

public static class AuthResultFactory
{
    /// <summary>
    /// Issues a new access token and a new refresh token.
    /// </summary>
    public static async Task<AuthDto> BuildAsync(
        UserManager<User> userManager,
        IJwtService jwtService,
        IRefreshTokenService refreshTokenService,
        User user)
    {
        var authDto = await BuildAccessAsync(userManager, jwtService, user);

        authDto.RefreshToken =
            await refreshTokenService.GenerateAsync(user);

        return authDto;
    }

    /// <summary>
    /// Issues only an access token (the caller supplies the refresh token).
    /// </summary>
    public static async Task<AuthDto> BuildAccessAsync(
        UserManager<User> userManager,
        IJwtService jwtService,
        User user)
    {
        var roleName = user.Role.ToString();

        var roles =
            (await userManager.GetRolesAsync(user)).ToList();

        if (!roles.Contains(roleName))
        {
            roles.Add(roleName);
        }

        return new AuthDto
        {
            Token = jwtService.GenerateTokenAsync(user, roles),
            Role = roleName,
            MustChangePassword = user.MustChangePassword
        };
    }
}
