using FluentValidation;
using MediatR;
using Microsoft.AspNetCore.Identity;
using MQHealth.Server.Application.Common;
using MQHealth.Server.Application.DTOs;
using MQHealth.Server.Domain.Entities;
using MQHealth.Server.Domain.Enums;

namespace MQHealth.Server.Features.Auth.Commands;

public class CheckEmail
{
    public class Command : IRequest<Result<CheckEmailResultDto>>
    {
        public required string Email { get; set; }
    }

    public class CommandValidator : AbstractValidator<Command>
    {
        public CommandValidator()
        {
            RuleFor(x => x.Email)
                .NotEmpty()
                    .WithMessage("Email is required.")
                .EmailAddress()
                    .WithMessage("Invalid email format.");
        }
    }

    public class CommandHandler(
        UserManager<User> userManager)
        : IRequestHandler<Command, Result<CheckEmailResultDto>>
    {
        private readonly UserManager<User> _userManager = userManager;

        public async Task<Result<CheckEmailResultDto>> Handle(
            Command request,
            CancellationToken cancellationToken)
        {
            var email = request.Email.Trim();

            var user =
                await _userManager.FindByEmailAsync(email);

            if (user == null)
            {
                return Result<CheckEmailResultDto>.Failure(
                    ApiErrorCode.Unauthorized,
                    "Invalid credentials.");
            }

            if (user.Status == UserStatus.Rejected)
            {
                return Result<CheckEmailResultDto>.Failure(
                    ApiErrorCode.Forbidden,
                    "You are not allowed to access the system.");
            }

            if (user.Status == UserStatus.Pending)
            {
                return Result<CheckEmailResultDto>.Failure(
                    ApiErrorCode.Forbidden,
                    "Your account is pending admin approval.");
            }

            var hasPassword =
                await _userManager.HasPasswordAsync(user);

            return Result<CheckEmailResultDto>.Success(
                new CheckEmailResultDto
                {
                    RequiresPassword = hasPassword
                });
        }
    }
}
