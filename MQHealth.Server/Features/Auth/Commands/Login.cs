using FluentValidation;
using MediatR;
using Microsoft.AspNetCore.Identity;
using MQHealth.Server.Application.Common;
using MQHealth.Server.Application.DTOs;
using MQHealth.Server.Domain.Entities;
using MQHealth.Server.Domain.Enums;
using MQHealth.Server.Infrastructure.Authentication;

namespace MQHealth.Server.Features.Auth.Commands;

public class Login
{
    public class Command : IRequest<Result<AuthDto>>
    {
        public required string Email { get; set; }
        public required string Password { get; set; }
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
                    .WithMessage("Password is required.");
        }
    }

    public class CommandHandler(
        UserManager<User> userManager,
        SignInManager<User> signInManager,
        IJwtService jwtService,
        IRefreshTokenService refreshTokenService)
        : IRequestHandler<Command, Result<AuthDto>>
    {
        private readonly UserManager<User> _userManager = userManager;
        private readonly SignInManager<User> _signInManager = signInManager;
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
                // Hash anyway so an unknown email takes as long as a wrong password.
                _userManager.PasswordHasher.VerifyHashedPassword(
                    DummyUser,
                    DummyPasswordHash(_userManager),
                    request.Password);

                return InvalidCredentials();
            }

            var passwordValid =
                await _signInManager.CheckPasswordSignInAsync(
                    user,
                    request.Password,
                    lockoutOnFailure: true);

            // A locked account gets the same answer as a wrong password, so
            // the response never reveals which emails have accounts.
            if (!passwordValid.Succeeded)
            {
                return InvalidCredentials();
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

            var authDto =
                await AuthResultFactory.BuildAsync(
                    _userManager,
                    _jwtService,
                    _refreshTokenService,
                    user);

            return Result<AuthDto>.Success(authDto);
        }

        private static readonly User DummyUser = new()
        {
            FirstName = string.Empty,
            LastName = string.Empty
        };

        private static string? _dummyPasswordHash;

        private static string DummyPasswordHash(UserManager<User> userManager) =>
            _dummyPasswordHash ??= userManager.PasswordHasher.HashPassword(
                DummyUser,
                Guid.NewGuid().ToString());

        private static Result<AuthDto> InvalidCredentials() =>
            Result<AuthDto>.Failure(
                ApiErrorCode.Unauthorized,
                "Invalid email or password. Repeated failed attempts lock the account for 15 minutes.");
    }
}