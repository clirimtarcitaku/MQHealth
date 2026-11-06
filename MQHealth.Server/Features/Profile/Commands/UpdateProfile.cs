using FluentValidation;
using MediatR;
using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.Mvc.ModelBinding;
using MQHealth.Server.Application.Common;
using MQHealth.Server.Application.DTOs;
using MQHealth.Server.Domain.Entities;
using MQHealth.Server.Infrastructure.Storage;

namespace MQHealth.Server.Features.Profile.Commands;

/// <summary>
/// Updates the current user's name, address and (optionally) profile
/// picture. Passwords are changed through /api/auth/change-password, which
/// also issues the new token pair.
/// </summary>
public class UpdateProfile
{
    public class Command : IRequest<Result<ProfileDto>>
    {
        [BindNever]
        public Guid UserId { get; set; }

        public required string FirstName { get; set; }
        public required string LastName { get; set; }
        public string? HomeAddress { get; set; }
        public IFormFile? ProfilePicture { get; set; }
    }

    public class CommandValidator : AbstractValidator<Command>
    {
        public CommandValidator()
        {
            RuleFor(x => x.UserId)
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
        UserManager<User> userManager,
        ProfilePictureStorage pictureStorage)
        : IRequestHandler<Command, Result<ProfileDto>>
    {
        private readonly UserManager<User> _userManager = userManager;
        private readonly ProfilePictureStorage _pictureStorage = pictureStorage;

        public async Task<Result<ProfileDto>> Handle(
            Command request,
            CancellationToken cancellationToken)
        {
            var user =
                await _userManager.FindByIdAsync(request.UserId.ToString());

            if (user == null)
            {
                return Result<ProfileDto>.Failure(
                    ApiErrorCode.NotFound,
                    "Profile not found.");
            }

            if (request.ProfilePicture != null &&
                await _pictureStorage.ValidateAsync(request.ProfilePicture) is { } pictureError)
            {
                return Result<ProfileDto>.Failure(
                    ApiErrorCode.BadRequest,
                    pictureError);
            }

            var oldPictureFileName = user.ProfilePictureFileName;
            string? newPictureFileName = null;

            if (request.ProfilePicture != null)
            {
                newPictureFileName = await _pictureStorage.SaveAsync(
                    user.Id,
                    request.ProfilePicture,
                    cancellationToken);

                user.ProfilePictureFileName = newPictureFileName;
                user.ProfilePictureUrl = ProfilePictureStorage.UrlFor(user.Id, newPictureFileName);
            }

            user.FirstName = request.FirstName.Trim();
            user.LastName = request.LastName.Trim();
            user.HomeAddress = string.IsNullOrWhiteSpace(request.HomeAddress)
                ? null
                : request.HomeAddress.Trim();
            user.UpdatedAt = DateTime.UtcNow;

            IdentityResult result;

            try
            {
                result = await _userManager.UpdateAsync(user);
            }
            catch
            {
                _pictureStorage.Delete(user.Id, newPictureFileName);
                throw;
            }

            if (!result.Succeeded)
            {
                _pictureStorage.Delete(user.Id, newPictureFileName);

                return Result<ProfileDto>.Failure(
                    ApiErrorCode.BadRequest,
                    "Could not update profile.",
                    result.Errors.Select(x => x.Description).ToList());
            }

            // Only now that the new picture is saved for good.
            if (newPictureFileName != null)
            {
                _pictureStorage.Delete(user.Id, oldPictureFileName);
            }

            return Result<ProfileDto>.Success(user.ToProfileDto());
        }
    }
}
