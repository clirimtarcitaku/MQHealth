using FluentValidation;
using MediatR;
using Microsoft.AspNetCore.Identity;
using MQHealth.Server.Application.Responses;
using MQHealth.Server.Domain.Enums;

namespace MQHealth.Server.Features.Auth.Commands;

public class Register
{
    public class Command : IRequest<AuthResponse>
    {
        public required string FirstName { get; set; }
        public required string LastName { get; set; }
        public required string Email { get; set; }
        public required string Password { get; set; }
        public string? HomeAddress { get; set; }
        public required UserRole Role { get; set; }
    }

    public class CommandValidator : AbstractValidator<Command>
    {
        public CommandValidator()
        {
            RuleFor(x => x.FirstName)
                .NotEmpty()
                    .WithMessage("First name is required.")
                .MaximumLength(50)
                    .WithMessage("First name cannot exceed 50 characters.");

            RuleFor(x => x.LastName)
                .NotEmpty()
                    .WithMessage("Last name is required.")
                .MaximumLength(50)
                    .WithMessage("Last name cannot exceed 50 characters.");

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

            RuleFor(x => x.HomeAddress)
                .MaximumLength(250)
                    .WithMessage("Address cannot exceed 250 characters.")
                .When(x => !string.IsNullOrWhiteSpace(x.HomeAddress));

            RuleFor(x => x.Role)
                .IsInEnum()
                    .WithMessage("Invalid user role.");

            RuleFor(x => x.Role)
                .NotEqual(UserRole.Admin)
                    .WithMessage("Admin registration is not allowed.");
        }
    }

    public class CommandHandler(
        UserManager<Domain.Entities.User> userManager)
        : IRequestHandler<Command, AuthResponse>
    {
        private readonly UserManager<Domain.Entities.User> _userManager =
            userManager;

        public async Task<AuthResponse> Handle(
            Command request,
            CancellationToken cancellationToken)
        {
            var email = request.Email.Trim();

            var existingUser =
                await _userManager.FindByEmailAsync(email);

            if (existingUser != null)
            {
                return new AuthResponse
                {
                    Success = false,
                    Message = "Email already exists"
                };
            }

            var user = new Domain.Entities.User
            {
                FirstName = request.FirstName.Trim(),
                LastName = request.LastName.Trim(),
                Email = email,
                UserName = email,
                HomeAddress = string.IsNullOrWhiteSpace(request.HomeAddress)
                    ? null
                    : request.HomeAddress.Trim(),
                Role = request.Role,
                Status = UserStatus.Pending,
                ProfilePictureUrl = null,
                ProfilePictureFileName = null
            };

            var result =
                await _userManager.CreateAsync(user, request.Password);

            if (!result.Succeeded)
            {
                return new AuthResponse
                {
                    Success = false,
                    Message = string.Join(
                        "; ",
                        result.Errors.Select(x => x.Description))
                };
            }

            await _userManager.AddToRoleAsync(
                user,
                request.Role.ToString());

            return new AuthResponse
            {
                Success = true,
                Message = "Registration request submitted successfully. Await admin approval."
            };
        }
    }
}