using System.Security.Claims;
using MediatR;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.RateLimiting;
using MQHealth.Server.Api;
using MQHealth.Server.Api.Filters;
using MQHealth.Server.Application.Common;
using MQHealth.Server.Application.DTOs;
using MQHealth.Server.Application.Extensions;
using MQHealth.Server.Features.Auth.Commands;
using MQHealth.Server.Features.Profile.Commands;

namespace MQHealth.Server.Api.Controllers;

[ApiController]
[Route("api/[controller]")]
[AllowWhilePasswordChangeRequired]
public class AuthController(
    IMediator mediator,
    IConfiguration configuration) : ApiControllerBase
{
    public const string AuthRateLimitPolicy = "auth";

    private readonly IMediator _mediator = mediator;
    private readonly IConfiguration _configuration = configuration;

    [HttpPost("login")]
    [EnableRateLimiting(AuthRateLimitPolicy)]
    public async Task<IActionResult> Login(
        [FromBody] Login.Command command)
    {
        var result =
            await _mediator.Send(command);

        ApplyRefreshTokenCookie(result);

        return this.ToActionResult(result);
    }

    [HttpPost("refresh")]
    [EnableRateLimiting(AuthRateLimitPolicy)]
    public async Task<IActionResult> Refresh()
    {
        var refreshToken = Request.Cookies[RefreshTokenCookie.Name];

        if (string.IsNullOrEmpty(refreshToken))
        {
            return this.ToActionResult(Result<AuthDto>.Failure(
                ApiErrorCode.Unauthorized,
                "No active session."));
        }

        var result =
            await _mediator.Send(new RefreshToken.Command
            {
                Token = refreshToken
            });

        if (result.IsSuccess)
        {
            ApplyRefreshTokenCookie(result);
        }
        else
        {
            DeleteRefreshTokenCookie();
        }

        return this.ToActionResult(result);
    }

    [Authorize]
    [HttpPost("change-password")]
    public async Task<IActionResult> ChangePassword(
        [FromBody] ChangePassword.Command command)
    {
        var userId = CurrentUserId;

        command.CurrentUserId = userId;

        var result =
            await _mediator.Send(command);

        ApplyRefreshTokenCookie(result);

        return this.ToActionResult(result);
    }

    [HttpPost("logout")]
    public async Task<IActionResult> Logout()
    {
        var refreshToken = Request.Cookies[RefreshTokenCookie.Name];

        if (!string.IsNullOrEmpty(refreshToken))
        {
            await _mediator.Send(new Logout.Command
            {
                Token = refreshToken
            });
        }

        DeleteRefreshTokenCookie();

        return this.ToActionResult(Result<bool>.Success(true));
    }

    private void ApplyRefreshTokenCookie(Result<AuthDto> result)
    {
        var refreshToken = result.Value?.RefreshToken;

        if (!result.IsSuccess || string.IsNullOrEmpty(refreshToken))
        {
            return;
        }

        RefreshTokenCookie.Append(
            Response,
            refreshToken,
            RefreshTokenCookie.ExpireDays(_configuration));
    }

    private void DeleteRefreshTokenCookie() =>
        RefreshTokenCookie.Delete(Response);
}
