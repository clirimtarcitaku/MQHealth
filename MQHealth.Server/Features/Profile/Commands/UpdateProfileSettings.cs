using FluentValidation;
using MediatR;
using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.Mvc.ModelBinding;
using Microsoft.EntityFrameworkCore;
using MQHealth.Server.Application.Common;
using MQHealth.Server.Application.DTOs;
using MQHealth.Server.Infrastructure.Persistance;

namespace MQHealth.Server.Features.Profile.Commands;

public class UpdateProfileSettings
{
    public class Command : IRequest<Result<ProfileDto>>
    {
        [BindNever]
        public Guid RequestedUserId { get; set; }
        [BindNever]
        public Guid CurrentUserId { get; set; }
        [BindNever]
        public string WebRootPath { get; set; } = string.Empty;
        public required string FirstName { get; set; }
        public required string LastName { get; set; }
        public string? HomeAddress { get; set; }
        public IFormFile? ProfilePicture { get; set; }
        public string? CurrentPassword { get; set; }
        public string? NewPassword { get; set; }
        public string? ConfirmPassword { get; set; }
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

            When(HasPasswordChange, () =>
            {
                RuleFor(x => x.CurrentPassword)
                    .NotEmpty()
                    .WithMessage("Current password is required.");

                RuleFor(x => x.NewPassword)
                    .NotEmpty()
                    .WithMessage("New password is required.")
                    .MinimumLength(8)
                    .WithMessage("New password must be at least 8 characters long.");

                RuleFor(x => x.ConfirmPassword)
                    .Equal(x => x.NewPassword)
                    .WithMessage("Passwords do not match.");
            });
        }

        private static bool HasPasswordChange(Command command)
        {
            return !string.IsNullOrWhiteSpace(command.CurrentPassword) ||
                   !string.IsNullOrWhiteSpace(command.NewPassword) ||
                   !string.IsNullOrWhiteSpace(command.ConfirmPassword);
        }
    }

    public class CommandHandler(
        UserManager<Domain.Entities.User> userManager,
        AppDbContext context)
        : IRequestHandler<Command, Result<ProfileDto>>
    {
        private readonly UserManager<Domain.Entities.User> _userManager =
            userManager;

        private readonly AppDbContext _context = context;

        private static readonly string[] AllowedExtensions =
        [
            ".jpg",
            ".jpeg",
            ".png",
            ".webp"
        ];

        private static readonly string[] AllowedContentTypes =
        [
            "image/jpeg",
            "image/png",
            "image/webp"
        ];

        private const long MaxFileSize = 2 * 1024 * 1024;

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

            var wantsPasswordChange = HasPasswordChange(request);

            if (wantsPasswordChange)
            {
                var passwordValidationResult =
                    await ValidatePasswordChange(request, user);

                if (!passwordValidationResult.IsSuccess)
                {
                    return passwordValidationResult;
                }
            }

            var fileValidationResult =
                await ValidateProfilePicture(request.ProfilePicture);

            if (!fileValidationResult.IsSuccess)
            {
                return fileValidationResult;
            }

            string? newProfilePictureFileName = null;
            string? newProfilePictureFilePath = null;
            string? oldProfilePictureFilePath = null;

            await using var transaction =
                await _context.Database.BeginTransactionAsync(cancellationToken);

            try
            {
                if (request.ProfilePicture != null)
                {
                    var pictureResult =
                        await SaveProfilePictureFile(
                            request,
                            user,
                            cancellationToken);

                    newProfilePictureFileName = pictureResult.FileName;
                    newProfilePictureFilePath = pictureResult.FilePath;
                    oldProfilePictureFilePath = pictureResult.OldFilePath;

                    user.ProfilePictureFileName = newProfilePictureFileName;
                    user.ProfilePictureUrl =
                        $"/uploads/profile-pictures/{user.Id}/{newProfilePictureFileName}";
                }

                user.FirstName = request.FirstName.Trim();
                user.LastName = request.LastName.Trim();
                user.HomeAddress = string.IsNullOrWhiteSpace(request.HomeAddress)
                    ? null
                    : request.HomeAddress.Trim();
                user.UpdatedAt = DateTime.UtcNow;

                var updateResult =
                    await _userManager.UpdateAsync(user);

                if (!updateResult.Succeeded)
                {
                    await transaction.RollbackAsync(cancellationToken);

                    DeleteFileIfExists(newProfilePictureFilePath);

                    return Result<ProfileDto>.Failure(
                        ApiErrorCode.BadRequest,
                        "Could not update profile.",
                        updateResult.Errors
                            .Select(x => x.Description)
                            .ToList());
                }

                if (wantsPasswordChange)
                {
                    var passwordResult =
                        await _userManager.ChangePasswordAsync(
                            user,
                            request.CurrentPassword!,
                            request.NewPassword!);

                    if (!passwordResult.Succeeded)
                    {
                        await transaction.RollbackAsync(cancellationToken);

                        DeleteFileIfExists(newProfilePictureFilePath);

                        return Result<ProfileDto>.Failure(
                            ApiErrorCode.BadRequest,
                            "Could not change password.",
                            passwordResult.Errors
                                .Select(x => x.Description)
                                .ToList());
                    }
                }

                await transaction.CommitAsync(cancellationToken);

                DeleteFileIfExists(oldProfilePictureFilePath);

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
            catch
            {
                await transaction.RollbackAsync(cancellationToken);

                DeleteFileIfExists(newProfilePictureFilePath);

                return Result<ProfileDto>.Failure(
                    ApiErrorCode.InternalServerError,
                    "Something went wrong while updating profile settings.");
            }
        }

        private async Task<Result<ProfileDto>> ValidatePasswordChange(
            Command request,
            Domain.Entities.User user)
        {
            if (string.IsNullOrWhiteSpace(request.CurrentPassword))
            {
                return Result<ProfileDto>.Failure(
                    ApiErrorCode.BadRequest,
                    "Current password is required.");
            }

            if (string.IsNullOrWhiteSpace(request.NewPassword))
            {
                return Result<ProfileDto>.Failure(
                    ApiErrorCode.BadRequest,
                    "New password is required.");
            }

            if (string.IsNullOrWhiteSpace(request.ConfirmPassword))
            {
                return Result<ProfileDto>.Failure(
                    ApiErrorCode.BadRequest,
                    "Confirm password is required.");
            }

            if (request.NewPassword != request.ConfirmPassword)
            {
                return Result<ProfileDto>.Failure(
                    ApiErrorCode.BadRequest,
                    "Passwords do not match.");
            }

            if (request.CurrentPassword == request.NewPassword)
            {
                return Result<ProfileDto>.Failure(
                    ApiErrorCode.BadRequest,
                    "New password must be different from current password.");
            }

            var currentPasswordValid =
                await _userManager.CheckPasswordAsync(
                    user,
                    request.CurrentPassword);

            if (!currentPasswordValid)
            {
                return Result<ProfileDto>.Failure(
                    ApiErrorCode.BadRequest,
                    "Current password is incorrect.");
            }

            foreach (var passwordValidator in _userManager.PasswordValidators)
            {
                var validationResult =
                    await passwordValidator.ValidateAsync(
                        _userManager,
                        user,
                        request.NewPassword);

                if (!validationResult.Succeeded)
                {
                    return Result<ProfileDto>.Failure(
                        ApiErrorCode.BadRequest,
                        "New password does not meet password requirements.",
                        validationResult.Errors
                            .Select(x => x.Description)
                            .ToList());
                }
            }

            return Result<ProfileDto>.Success(new ProfileDto
            {
                Id = user.Id,
                FirstName = user.FirstName,
                LastName = user.LastName,
                Email = user.Email!,
                HomeAddress = user.HomeAddress,
                ProfilePictureUrl = user.ProfilePictureUrl,
                Role = user.Role.ToString(),
                Status = user.Status.ToString(),
                CreatedAt = user.CreatedAt,
                UpdatedAt = user.UpdatedAt
            });
        }

        private static async Task<Result<ProfileDto>> ValidateProfilePicture(
            IFormFile? file)
        {
            if (file == null)
            {
                return Result<ProfileDto>.Success(new ProfileDto
                {
                    Id = Guid.Empty,
                    FirstName = "",
                    LastName = "",
                    Email = "",
                    Role = "",
                    Status = ""
                });
            }

            if (file.Length == 0)
            {
                return Result<ProfileDto>.Failure(
                    ApiErrorCode.BadRequest,
                    "No file uploaded.");
            }

            if (file.Length > MaxFileSize)
            {
                return Result<ProfileDto>.Failure(
                    ApiErrorCode.BadRequest,
                    "Profile picture cannot exceed 2 MB.");
            }

            var extension =
                Path.GetExtension(file.FileName).ToLowerInvariant();

            if (!AllowedExtensions.Contains(extension))
            {
                return Result<ProfileDto>.Failure(
                    ApiErrorCode.BadRequest,
                    "Only JPG, PNG, and WEBP images are allowed.");
            }

            if (!AllowedContentTypes.Contains(file.ContentType))
            {
                return Result<ProfileDto>.Failure(
                    ApiErrorCode.BadRequest,
                    "Invalid image content type.");
            }

            if (!await HasValidImageSignature(file, extension))
            {
                return Result<ProfileDto>.Failure(
                    ApiErrorCode.BadRequest,
                    "Invalid image file.");
            }

            return Result<ProfileDto>.Success(new ProfileDto
            {
                Id = Guid.Empty,
                FirstName = "",
                LastName = "",
                Email = "",
                Role = "",
                Status = ""
            });
        }

        private static bool HasPasswordChange(Command request)
        {
            return !string.IsNullOrWhiteSpace(request.CurrentPassword) ||
                   !string.IsNullOrWhiteSpace(request.NewPassword) ||
                   !string.IsNullOrWhiteSpace(request.ConfirmPassword);
        }

        private static async Task<ProfilePictureSaveResult> SaveProfilePictureFile(
            Command request,
            Domain.Entities.User user,
            CancellationToken cancellationToken)
        {
            var extension =
                Path.GetExtension(request.ProfilePicture!.FileName)
                    .ToLowerInvariant();

            var uploadFolder =
                Path.Combine(
                    request.WebRootPath,
                    "uploads",
                    "profile-pictures",
                    user.Id.ToString());

            Directory.CreateDirectory(uploadFolder);

            var safeFileName =
                $"{Guid.NewGuid():N}{extension}";

            var filePath =
                Path.Combine(uploadFolder, safeFileName);

            await using (var stream = new FileStream(filePath, FileMode.Create))
            {
                await request.ProfilePicture.CopyToAsync(
                    stream,
                    cancellationToken);
            }

            var oldFilePath = string.IsNullOrWhiteSpace(user.ProfilePictureFileName)
                ? null
                : Path.Combine(uploadFolder, user.ProfilePictureFileName);

            return new ProfilePictureSaveResult
            {
                FileName = safeFileName,
                FilePath = filePath,
                OldFilePath = oldFilePath
            };
        }

        private static async Task<bool> HasValidImageSignature(
            IFormFile file,
            string extension)
        {
            var buffer = new byte[12];

            await using var stream = file.OpenReadStream();

            var bytesRead =
                await stream.ReadAsync(buffer.AsMemory(0, buffer.Length));

            if (bytesRead < 4)
            {
                return false;
            }

            return extension switch
            {
                ".jpg" or ".jpeg" =>
                    buffer[0] == 0xFF &&
                    buffer[1] == 0xD8 &&
                    buffer[2] == 0xFF,

                ".png" =>
                    bytesRead >= 8 &&
                    buffer[0] == 0x89 &&
                    buffer[1] == 0x50 &&
                    buffer[2] == 0x4E &&
                    buffer[3] == 0x47 &&
                    buffer[4] == 0x0D &&
                    buffer[5] == 0x0A &&
                    buffer[6] == 0x1A &&
                    buffer[7] == 0x0A,

                ".webp" =>
                    bytesRead >= 12 &&
                    buffer[0] == 0x52 &&
                    buffer[1] == 0x49 &&
                    buffer[2] == 0x46 &&
                    buffer[3] == 0x46 &&
                    buffer[8] == 0x57 &&
                    buffer[9] == 0x45 &&
                    buffer[10] == 0x42 &&
                    buffer[11] == 0x50,

                _ => false
            };
        }

        private static void DeleteFileIfExists(string? filePath)
        {
            if (string.IsNullOrWhiteSpace(filePath))
            {
                return;
            }

            if (File.Exists(filePath))
            {
                File.Delete(filePath);
            }
        }

        private class ProfilePictureSaveResult
        {
            public required string FileName { get; set; }

            public required string FilePath { get; set; }

            public string? OldFilePath { get; set; }
        }
    }
}