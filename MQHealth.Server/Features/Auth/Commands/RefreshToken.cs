using MediatR;
using Microsoft.AspNetCore.Identity;
using MQHealth.Server.Application.Common;
using MQHealth.Server.Application.DTOs;
using MQHealth.Server.Domain.Entities;
using MQHealth.Server.Infrastructure.Authentication;

namespace MQHealth.Server.Features.Auth.Commands;

public class RefreshToken
{
    public class Command : IRequest<Result<AuthDto>>
    {
        public required string Token { get; set; }
    }

    public class CommandHandler(
        UserManager<User> userManager,
        IJwtService jwtService,
        IRefreshTokenService refreshTokenService)
        : IRequestHandler<Command, Result<AuthDto>>
    {
        private readonly UserManager<User> _userManager = userManager;
        private readonly IJwtService _jwtService = jwtService;
        private readonly IRefreshTokenService _refreshTokenService = refreshTokenService;

        public async Task<Result<AuthDto>> Handle(
            Command request,
            CancellationToken cancellationToken)
        {
            var rotationResult =
                await _refreshTokenService.ValidateAndRotateAsync(
                    request.Token,
                    cancellationToken);

            if (!rotationResult.Succeeded)
            {
                return Result<AuthDto>.Failure(
                    ApiErrorCode.Unauthorized,
                    "Session expired. Please log in again.");
            }

            var user = rotationResult.User!;
            var roleName = user.Role.ToString();

            var roles =
                (await _userManager.GetRolesAsync(user)).ToList();

            if (!roles.Contains(roleName))
            {
                roles.Add(roleName);
            }

            var accessToken =
                _jwtService.GenerateTokenAsync(user, roles);

            return Result<AuthDto>.Success(new AuthDto
            {
                Token = accessToken,
                Role = roleName,
                RefreshToken = rotationResult.NewToken
            });
        }
    }
}
