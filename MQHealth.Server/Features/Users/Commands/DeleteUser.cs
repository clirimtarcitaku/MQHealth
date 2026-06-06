using FluentValidation;
using MediatR;
using Microsoft.AspNetCore.Identity;
using MQHealth.Server.Application.Responses;

namespace MQHealth.Server.Features.Users.Commands;

public class DeleteUser
{
    public class Command : IRequest<AuthResponse>
    {
        public Guid Id { get; set; }
    }

    public class CommandValidator : AbstractValidator<Command>
    {
        public CommandValidator()
        {
            RuleFor(x => x.Id)
                .NotEmpty()
                .WithMessage("User id is required.");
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
            var user =
                await _userManager.FindByIdAsync(request.Id.ToString());

            if (user == null)
            {
                return new AuthResponse
                {
                    Success = false,
                    Message = "User not found."
                };
            }

            var result =
                await _userManager.DeleteAsync(user);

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

            return new AuthResponse
            {
                Success = true,
                Message = "User deleted successfully."
            };
        }
    }
}