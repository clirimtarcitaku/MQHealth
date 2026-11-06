using FluentValidation;
using MediatR;
using Microsoft.AspNetCore.Identity;
using MQHealth.Server.Application.Common;
using MQHealth.Server.Application.DTOs;
using MQHealth.Server.Domain.Entities;
using MQHealth.Server.Features.Auth;
using MQHealth.Server.Infrastructure.Authentication;

namespace MQHealth.Server.Features.Profile.Commands;

/// <summary>
/// Changes the current user's password, clears the "must change password"
/// flag set by an admin, revokes every existing session and returns a fresh
/// token pair for the caller.
/// </summary>
public class ChangePassword
{
    public class Command : IRequest<Result<AuthDto>>
    {
        public Guid CurrentUserId { get; set; }

        public required string CurrentPassword { get; set; }
        public required string NewPassword { get; set; }
        public required string ConfirmPassword { get; set; }
    }

    public class CommandValidator : AbstractValidator<Command>
    {
        public CommandValidator()
        {
            RuleFor(x => x.CurrentUserId)
                .NotEmpty()
                .WithMessage("Current user id is required.");

            RuleFor(x => x.CurrentPassword)
                .NotEmpty()
                .WithMessage("Current password is required.");

            RuleFor(x => x.NewPassword)
                .NotEmpty()
                .WithMessage("New password is required.")
                .MinimumLength(8)
                .WithMessage("New password must be at least 8 characters long.");

            RuleFor(x => x.ConfirmPassword)
                .Equal(x => x.NewPassword)
                .WithMessage("Passwords do not match.");

            RuleFor(x => x.NewPassword)
                .NotEqual(x => x.CurrentPassword)
                .WithMessage("New password must be different from current password.");
        }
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
            var user =
                await _userManager.FindByIdAsync(
                    request.CurrentUserId.ToString());

            if (user == null)
            {
                return Result<AuthDto>.Failure(
                    ApiErrorCode.NotFound,
                    "Profile not found.");
            }

            var result =
                await _userManager.ChangePasswordAsync(
                    user,
                    request.CurrentPassword,
                    request.NewPassword);

            if (!result.Succeeded)
            {
                return Result<AuthDto>.Failure(
                    ApiErrorCode.BadRequest,
                    "Could not change password.",
                    result.Errors.Select(x => x.Description).ToList());
            }

            user.MustChangePassword = false;
            user.UpdatedAt = DateTime.UtcNow;
            await _userManager.UpdateAsync(user);

            await _refreshTokenService.RevokeAllForUserAsync(user.Id, cancellationToken);

            var authDto =
                await AuthResultFactory.BuildAsync(
                    _userManager,
                    _jwtService,
                    _refreshTokenService,
                    user);

            return Result<AuthDto>.Success(authDto);
        }
    }
}
