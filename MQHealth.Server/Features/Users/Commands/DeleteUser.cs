using FluentValidation;
using MediatR;
using Microsoft.AspNetCore.Identity;
using MQHealth.Server.Application.Common;
using MQHealth.Server.Application.DTOs;

namespace MQHealth.Server.Features.Users.Commands;

public class DeleteUser
{
    public class Command : IRequest<Result<MessageDto>>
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
        : IRequestHandler<Command, Result<MessageDto>>
    {
        private readonly UserManager<Domain.Entities.User> _userManager =
            userManager;

        public async Task<Result<MessageDto>> Handle(
            Command request,
            CancellationToken cancellationToken)
        {
            var user =
                await _userManager.FindByIdAsync(request.Id.ToString());

            if (user == null)
            {
                return Result<MessageDto>.Failure(
                    ApiErrorCode.NotFound,
                    "User not found.");
            }

            var result =
                await _userManager.DeleteAsync(user);

            if (!result.Succeeded)
            {
                return Result<MessageDto>.Failure(
                    ApiErrorCode.BadRequest,
                    "Could not delete user.",
                    result.Errors
                        .Select(x => x.Description)
                        .ToList());
            }

            return Result<MessageDto>.Success(new MessageDto
            {
                Message = "User deleted successfully."
            });
        }
    }
}