using FluentValidation;
using MediatR;
using Microsoft.AspNetCore.Identity;
using MQHealth.Server.Application.Common;
using MQHealth.Server.Application.DTOs;
using MQHealth.Server.Domain.Enums;

namespace MQHealth.Server.Features.Users.Commands;

public class UpdateUserStatus
{
    public class Command : IRequest<Result<MessageDto>>
    {
        public Guid UserId { get; set; }
        public UserStatus Status { get; set; }
    }

    public class CommandValidator : AbstractValidator<Command>
    {
        public CommandValidator()
        {
            RuleFor(x => x.UserId)
                .NotEmpty()
                .WithMessage("User id is required.");
            RuleFor(x => x.Status)
                .IsInEnum()
                .WithMessage("Invalid user status.");
        }
    }

    public class CommandHandler(
        UserManager<Domain.Entities.User> userManager)
        : IRequestHandler<Command, Result<MessageDto>>
    {
        private readonly UserManager<Domain.Entities.User> _userManager =
            userManager;

        public async Task<Result<MessageDto>> Handle(
            Command command,
            CancellationToken cancellationToken)
        {
            var user =
                await _userManager.FindByIdAsync(command.UserId.ToString());

            if (user == null)
            {
                return Result<MessageDto>.Failure(
                    ApiErrorCode.NotFound,
                    "User not found.");
            }

            if (user.Status == command.Status)
            {
                return Result<MessageDto>.Failure(
                    ApiErrorCode.Conflict,
                    $"User is already {command.Status.ToString().ToLower()}.");
            }

            user.Status = command.Status;
            user.UpdatedAt = DateTime.UtcNow;

            var result =
                await _userManager.UpdateAsync(user);

            if (!result.Succeeded)
            {
                return Result<MessageDto>.Failure(
                    ApiErrorCode.BadRequest,
                    "Could not update user status.",
                    result.Errors
                        .Select(x => x.Description)
                        .ToList());
            }

            return Result<MessageDto>.Success(new MessageDto
            {
                Message = command.Status switch
                {
                    UserStatus.Pending => "User status changed to pending successfully.",
                    UserStatus.Approved => "User approved successfully.",
                    UserStatus.Rejected => "User rejected successfully.",
                    _ => "User status updated successfully."
                }
            });
        }
    }
}