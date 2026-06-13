using FluentValidation;
using MediatR;
using Microsoft.AspNetCore.Identity;
using MQHealth.Server.Application.Common;
using MQHealth.Server.Application.DTOs;

namespace MQHealth.Server.Features.Profile.Commands;

public class ChangePassword
{
    public class Command : IRequest<Result<MessageDto>>
    {
        public Guid RequestedUserId { get; set; }
        public Guid CurrentUserId { get; set; }

        public required string CurrentPassword { get; set; }
        public required string NewPassword { get; set; }
        public required string ConfirmPassword { get; set; }
    }

    public class CommandValidator : AbstractValidator<Command>
    {
        public CommandValidator()
        {
            RuleFor(x => x.RequestedUserId)
                .NotEmpty()
                .WithMessage("Requested user id is required.");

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
        }
    }

    public class CommandHandler(
        UserManager<Domain.Entities.User> userManager)
        : IRequestHandler<Command, Result<MessageDto>>
    {
        private readonly UserManager<Domain.Entities.User> _userManager =
            userManager;

        public async Task<Result<MessageDto>> Handle(
            Command request,
            CancellationToken cancellationToken)
        {
            if (request.RequestedUserId != request.CurrentUserId)
            {
                return Result<MessageDto>.Failure(
                    ApiErrorCode.Forbidden,
                    "You are not allowed to change this password.");
            }

            var user =
                await _userManager.FindByIdAsync(
                    request.RequestedUserId.ToString());

            if (user == null)
            {
                return Result<MessageDto>.Failure(
                    ApiErrorCode.NotFound,
                    "Profile not found.");
            }

            if (request.CurrentPassword == request.NewPassword)
            {
                return Result<MessageDto>.Failure(
                    ApiErrorCode.BadRequest,
                    "New password must be different from current password.");
            }

            var result =
                await _userManager.ChangePasswordAsync(
                    user,
                    request.CurrentPassword,
                    request.NewPassword);

            if (!result.Succeeded)
            {
                return Result<MessageDto>.Failure(
                    ApiErrorCode.BadRequest,
                    "Could not change password.",
                    result.Errors.Select(x => x.Description).ToList());
            }

            user.UpdatedAt = DateTime.UtcNow;
            await _userManager.UpdateAsync(user);

            return Result<MessageDto>.Success(new MessageDto
            {
                Message = "Password changed successfully."
            });
        }
    }
}
