using MediatR;
using Microsoft.AspNetCore.Mvc;
using MQHealth.Server.Application.Common;
using MQHealth.Server.Application.DTOs;
using MQHealth.Server.Features.Auth.Commands;

namespace MQHealth.Server.Api.Controllers;

[ApiController]
[Route("api/[controller]")]
public class AuthController(
    IMediator mediator,
    IConfiguration configuration)
        : ControllerBase
{
    private const string RefreshTokenCookieName = "refreshToken";

    private readonly IMediator _mediator = mediator;
    private readonly IConfiguration _configuration = configuration;

    [HttpPost("check-email")]
    public async Task<IActionResult> CheckEmail(
        [FromBody] CheckEmail.Command command)
    {
        var result =
            await _mediator.Send(command);

        return Ok(result);
    }

    [HttpPost("activate")]
    public async Task<IActionResult> Activate(
        [FromBody] Activate.Command command)
    {
        var result =
            await _mediator.Send(command);

        ApplyRefreshTokenCookie(result);

        return Ok(result);
    }

    [HttpPost("login")]
    public async Task<IActionResult> Login(
        [FromBody] Login.Command command)
    {
        var result =
            await _mediator.Send(command);

        ApplyRefreshTokenCookie(result);

        return Ok(result);
    }

    [HttpPost("refresh")]
    public async Task<IActionResult> Refresh()
    {
        var refreshToken = Request.Cookies[RefreshTokenCookieName];

        if (string.IsNullOrEmpty(refreshToken))
        {
            return Ok(Result<AuthDto>.Failure(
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

        return Ok(result);
    }

    [HttpPost("logout")]
    public async Task<IActionResult> Logout()
    {
        var refreshToken = Request.Cookies[RefreshTokenCookieName];

        if (!string.IsNullOrEmpty(refreshToken))
        {
            await _mediator.Send(new Logout.Command
            {
                Token = refreshToken
            });
        }

        DeleteRefreshTokenCookie();

        return Ok(Result<bool>.Success(true));
    }

    private void ApplyRefreshTokenCookie(Result<AuthDto> result)
    {
        var refreshToken = result.Value?.RefreshToken;

        if (!result.IsSuccess || string.IsNullOrEmpty(refreshToken))
        {
            return;
        }

        Response.Cookies.Append(
            RefreshTokenCookieName,
            refreshToken,
            new CookieOptions
            {
                HttpOnly = true,
                Secure = true,
                SameSite = SameSiteMode.Strict,
                Path = "/api/auth",
                Expires = DateTimeOffset.UtcNow.AddDays(RefreshTokenExpireDays)
            });
    }

    private void DeleteRefreshTokenCookie()
    {
        Response.Cookies.Delete(
            RefreshTokenCookieName,
            new CookieOptions
            {
                Path = "/api/auth"
            });
    }

    private int RefreshTokenExpireDays =>
        _configuration.GetValue<int?>("Jwt:RefreshTokenExpireDays") ?? 14;
}