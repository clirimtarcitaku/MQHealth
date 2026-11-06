using FluentValidation;
using MediatR;
using Microsoft.AspNetCore.Identity;
using MQHealth.Server.Application.Common;
using MQHealth.Server.Application.DTOs;
using MQHealth.Server.Domain.Entities;
using MQHealth.Server.Infrastructure.Authentication;

namespace MQHealth.Server.Features.Users.Commands;

/// <summary>
/// Admin sets a new temporary password for a user. The user is signed out
/// everywhere and must choose their own password at the next login.
/// </summary>
public class ResetUserPassword
{
    public class Command : IRequest<Result<MessageDto>>, IAuditable
    {
        Guid? IAuditable.AuditTargetId => UserId;

        public Guid UserId { get; set; }
        public required string Password { get; set; }
    }

    public class CommandValidator : AbstractValidator<Command>
    {
        public CommandValidator()
        {
            RuleFor(x => x.UserId)
                .NotEmpty()
                .WithMessage("User id is required.");

            RuleFor(x => x.Password)
                .NotEmpty()
                    .WithMessage("Temporary password is required.")
                .MinimumLength(8)
                    .WithMessage("Temporary password must be at least 8 characters long.");
        }
    }

    public class CommandHandler(
        UserManager<User> userManager,
        IRefreshTokenService refreshTokenService)
        : IRequestHandler<Command, Result<MessageDto>>
    {
        private readonly UserManager<User> _userManager = userManager;
        private readonly IRefreshTokenService _refreshTokenService = refreshTokenService;

        public async Task<Result<MessageDto>> Handle(
            Command request,
            CancellationToken cancellationToken)
        {
            var user =
                await _userManager.FindByIdAsync(request.UserId.ToString());

            if (user == null)
            {
                return Result<MessageDto>.Failure(
                    ApiErrorCode.NotFound,
                    "User not found.");
            }

            // One step: the old password stays in place if the new one is
            // rejected. Also rotates the security stamp, which ends every
            // access token the user still holds.
            var resetToken = await _userManager.GeneratePasswordResetTokenAsync(user);

            var resetResult = await _userManager.ResetPasswordAsync(
                user,
                resetToken,
                request.Password);

            if (!resetResult.Succeeded)
            {
                return Failure(resetResult);
            }

            user.MustChangePassword = true;
            user.UpdatedAt = DateTime.UtcNow;
            await _userManager.UpdateAsync(user);
            await _userManager.ResetAccessFailedCountAsync(user);
            await _userManager.SetLockoutEndDateAsync(user, null);

            await _refreshTokenService.RevokeAllForUserAsync(user.Id, cancellationToken);

            return Result<MessageDto>.Success(new MessageDto
            {
                Message = "Temporary password set. The user must change it at the next login."
            });
        }

        private static Result<MessageDto> Failure(IdentityResult result) =>
            Result<MessageDto>.Failure(
                ApiErrorCode.BadRequest,
                "Could not set the temporary password.",
                result.Errors.Select(x => x.Description).ToList());
    }
}
