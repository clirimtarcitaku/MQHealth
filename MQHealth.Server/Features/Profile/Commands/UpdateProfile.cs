using FluentValidation;
using MediatR;
using Microsoft.AspNetCore.Identity;
using MQHealth.Server.Application.Common;
using MQHealth.Server.Application.DTOs;

namespace MQHealth.Server.Features.Profile.Commands;

public class UpdateProfile
{
    public class Command : IRequest<Result<ProfileDto>>
    {
        public Guid RequestedUserId { get; set; }
        public Guid CurrentUserId { get; set; }
        public required string FirstName { get; set; }
        public required string LastName { get; set; }
        public string? HomeAddress { get; set; }
    }

    public class CommandValidator : AbstractValidator<Command>
    {
        public CommandValidator()
        {
            RuleFor(x => x.RequestedUserId)
                .NotEmpty()
                .WithMessage("Requested user id is required.");
            RuleFor(x => x.CurrentUserId)
                .NotEmpty()
                .WithMessage("Current user id is required.");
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
            RuleFor(x => x.HomeAddress)
                .MaximumLength(250)
                    .WithMessage("Address cannot exceed 250 characters.")
                .When(x => !string.IsNullOrWhiteSpace(x.HomeAddress));
        }
    }

    public class CommandHandler(
        UserManager<Domain.Entities.User> userManager)
        : IRequestHandler<Command, Result<ProfileDto>>
    {
        private readonly UserManager<Domain.Entities.User> _userManager =
            userManager;

        public async Task<Result<ProfileDto>> Handle(
            Command request,
            CancellationToken cancellationToken)
        {
            if (request.RequestedUserId != request.CurrentUserId)
            {
                return Result<ProfileDto>.Failure(
                    ApiErrorCode.Forbidden,
                    "You are not allowed to update this profile.");
            }

            var user =
                await _userManager.FindByIdAsync(
                    request.RequestedUserId.ToString());

            if (user == null)
            {
                return Result<ProfileDto>.Failure(
                    ApiErrorCode.NotFound,
                    "Profile not found.");
            }

            user.FirstName = request.FirstName.Trim();
            user.LastName = request.LastName.Trim();
            user.HomeAddress = string.IsNullOrWhiteSpace(request.HomeAddress)
                ? null
                : request.HomeAddress.Trim();
            user.UpdatedAt = DateTime.UtcNow;

            var result =
                await _userManager.UpdateAsync(user);

            if (!result.Succeeded)
            {
                return Result<ProfileDto>.Failure(
                    ApiErrorCode.BadRequest,
                    "Could not update profile.",
                    result.Errors
                        .Select(x => x.Description)
                        .ToList());
            }

            var roles =
                await _userManager.GetRolesAsync(user);

            return Result<ProfileDto>.Success(new ProfileDto
            {
                Id = user.Id,
                FirstName = user.FirstName,
                LastName = user.LastName,
                Email = user.Email!,
                HomeAddress = user.HomeAddress,
                ProfilePictureUrl = user.ProfilePictureUrl,
                Role = roles.FirstOrDefault() ?? user.Role.ToString(),
                Status = user.Status.ToString(),
                CreatedAt = user.CreatedAt,
                UpdatedAt = user.UpdatedAt
            });
        }
    }
}