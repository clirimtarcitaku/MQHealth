using FluentValidation;
using MediatR;
using Microsoft.AspNetCore.Identity;
using MQHealth.Server.Application.Responses;
using MQHealth.Server.Domain.Enums;

namespace MQHealth.Server.Features.Users.Commands;

public class UserApproval
{
    public class Command : IRequest<UserApprovalResponse>
    {
        public Guid UserId { get; set; }
        public bool Accepted { get; set; }
    }

    public class CommandValidator : AbstractValidator<Command>
    {
        public CommandValidator()
        {
            RuleFor(x => x.UserId)
                .NotEmpty()
                .WithMessage("User id is required.");
        }
    }

    public class CommandHandler(
        UserManager<Domain.Entities.User> userManager)
        : IRequestHandler<Command, UserApprovalResponse>
    {
        private readonly UserManager<Domain.Entities.User> _userManager =
            userManager;

        public async Task<UserApprovalResponse> Handle(
            Command command,
            CancellationToken cancellationToken)
        {
            var user =
                await _userManager.FindByIdAsync(command.UserId.ToString());

            if (user == null)
            {
                return new UserApprovalResponse
                {
                    Success = false,
                    Message = "User not found."
                };
            }

            var newStatus =
                command.Accepted
                    ? UserStatus.Approved
                    : UserStatus.Rejected;

            if (user.Status == newStatus)
            {
                return new UserApprovalResponse
                {
                    Success = false,
                    Message = command.Accepted
                        ? "User is already approved."
                        : "User is already rejected."
                };
            }

            user.Status = newStatus;
            user.UpdatedAt = DateTime.UtcNow;

            var result =
                await _userManager.UpdateAsync(user);

            if (!result.Succeeded)
            {
                return new UserApprovalResponse
                {
                    Success = false,
                    Message = string.Join(
                        "; ",
                        result.Errors.Select(x => x.Description))
                };
            }

            return new UserApprovalResponse
            {
                Success = true,
                Message = command.Accepted
                    ? "User approved successfully."
                    : "User rejected successfully."
            };
        }
    }
}