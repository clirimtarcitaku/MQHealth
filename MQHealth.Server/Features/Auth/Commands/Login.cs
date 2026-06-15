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
        IJwtService jwtService)
        : IRequestHandler<Command, Result<AuthDto>>
    {
        private readonly UserManager<User> _userManager = userManager;
        private readonly SignInManager<User> _signInManager = signInManager;
        private readonly IJwtService _jwtService = jwtService;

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
                    ApiErrorCode.Unauthorized,
                    "Invalid credentials.");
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

            var passwordValid =
                await _signInManager.CheckPasswordSignInAsync(
                    user,
                    request.Password,
                    false);

            if (!passwordValid.Succeeded)
            {
                return Result<AuthDto>.Failure(
                    ApiErrorCode.Unauthorized,
                    "Invalid credentials.");
            }

            var roleName = user.Role.ToString();

            var roles =
                (await _userManager.GetRolesAsync(user)).ToList();

            if (!roles.Contains(roleName))
            {
                roles.Add(roleName);
            }

            var token =
                _jwtService.GenerateTokenAsync(user, roles);

            return Result<AuthDto>.Success(new AuthDto
            {
                Token = token,
                Role = roleName
            });
        }
    }
}