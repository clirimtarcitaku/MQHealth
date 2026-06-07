using FluentValidation;
using MediatR;
using Microsoft.AspNetCore.Identity;
using MQHealth.Server.Application.Responses;
using MQHealth.Server.Domain.Enums;
using MQHealth.Server.Infrastructure.Authentication;

namespace MQHealth.Server.Features.Auth.Commands;

public class Login
{
    public class Command : IRequest<AuthResponse>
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
        UserManager<Domain.Entities.User> userManager,
        SignInManager<Domain.Entities.User> signInManager,
        IJwtService jwtService)
        : IRequestHandler<Command, AuthResponse>
    {
        private readonly UserManager<Domain.Entities.User> _userManager = userManager;

        private readonly SignInManager<Domain.Entities.User> _signInManager =
            signInManager;

        private readonly IJwtService _jwtService = jwtService;

        public async Task<AuthResponse> Handle(
            Command request,
            CancellationToken cancellationToken)
        {
            var user =
                await _userManager.FindByEmailAsync(request.Email);

            if (user == null)
            {
                return new AuthResponse
                {
                    Success = false,
                    Message = "Invalid credentials"
                };
            }

            if (user.Status == UserStatus.Rejected)
            {
                return new AuthResponse
                {
                    Success = false,
                    Message = "You are not allowed to access the system"
                };
            }

            if (user.Status == UserStatus.Pending)
            {
                return new AuthResponse
                {
                    Success = false,
                    Message = "Your account is pending admin approval"
                };
            }

            var passwordValid =
                await _signInManager.CheckPasswordSignInAsync(
                    user,
                    request.Password,
                    false);

            if (!passwordValid.Succeeded)
            {
                return new AuthResponse
                {
                    Success = false,
                    Message = "Invalid credentials"
                };
            }

            var roles =
                await _userManager.GetRolesAsync(user);

            var token =
                _jwtService.GenerateTokenAsync(user, roles);

            return new AuthResponse
            {
                Success = true,
                Message = "Login successful",
                Token = token,
                Role = roles.FirstOrDefault()
            };
        }
    }
}