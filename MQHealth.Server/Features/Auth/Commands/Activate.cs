using FluentValidation;
using MediatR;
using Microsoft.AspNetCore.Identity;
using MQHealth.Server.Application.Common;
using MQHealth.Server.Application.DTOs;
using MQHealth.Server.Domain.Entities;
using MQHealth.Server.Domain.Enums;
using MQHealth.Server.Infrastructure.Authentication;

namespace MQHealth.Server.Features.Auth.Commands;

public class Activate
{
    public class Command : IRequest<Result<AuthDto>>
    {
        public required string Email { get; set; }
        public required string Password { get; set; }
        public required string ConfirmPassword { get; set; }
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

            RuleFor(x => x.Password)
                .NotEmpty()
                    .WithMessage("Password is required.")
                .MinimumLength(8)
                    .WithMessage("Password must be at least 8 characters long.");

            RuleFor(x => x.ConfirmPassword)
                .Equal(x => x.Password)
                    .WithMessage("Passwords do not match.");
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
            var email = request.Email.Trim();

            var user =
                await _userManager.FindByEmailAsync(email);

            if (user == null)
            {
                return Result<AuthDto>.Failure(
                    ApiErrorCode.NotFound,
                    "User not found.");
            }

            if (user.Status == UserStatus.Rejected)
            {
                return Result<AuthDto>.Failure(
                    ApiErrorCode.Forbidden,
                    "You are not allowed to access the system.");
            }

            if (user.Status == UserStatus.Pending)
            {
                return Result<AuthDto>.Failure(
                    ApiErrorCode.Forbidden,
                    "Your account is pending admin approval.");
            }

            if (await _userManager.HasPasswordAsync(user))
            {
                return Result<AuthDto>.Failure(
                    ApiErrorCode.Conflict,
                    "Account already activated. Please login.");
            }

            var addPasswordResult =
                await _userManager.AddPasswordAsync(user, request.Password);

            if (!addPasswordResult.Succeeded)
            {
                return Result<AuthDto>.Failure(
                    ApiErrorCode.BadRequest,
                    "Could not activate account.",
                    addPasswordResult.Errors
                        .Select(x => x.Description)
                        .ToList());
            }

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
