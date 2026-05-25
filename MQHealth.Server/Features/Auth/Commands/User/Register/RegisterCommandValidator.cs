using FluentValidation;
using MQHealth.Server.Domain.Enums;

namespace MQHealth.Server.Features.Auth.Commands.User.Register;

public class RegisterCommandValidator : AbstractValidator<RegisterCommand>
{
    public RegisterCommandValidator()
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
        RuleFor(x => x.Role)
            .NotEmpty()
                .WithMessage("Role is required.")
            .IsInEnum()
                .WithMessage("Invalid user role.");
        RuleFor(x => x.Role)
            .NotEqual(UserRole.Admin)
                .WithMessage("Admin registration is not allowed.");
    }
}
