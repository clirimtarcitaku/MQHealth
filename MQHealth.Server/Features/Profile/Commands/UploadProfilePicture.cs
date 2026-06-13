using MediatR;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Identity;
using MQHealth.Server.Application.Common;
using MQHealth.Server.Application.DTOs;

namespace MQHealth.Server.Features.Profile.Commands;

public class UploadProfilePicture
{
    public class Command : IRequest<Result<ProfileDto>>
    {
        public Guid RequestedUserId { get; set; }
        public Guid CurrentUserId { get; set; }
        public required IFormFile File { get; set; }
        public required string WebRootPath { get; set; }
    }

    public class CommandHandler(
        UserManager<Domain.Entities.User> userManager)
        : IRequestHandler<Command, Result<ProfileDto>>
    {
        private readonly UserManager<Domain.Entities.User> _userManager =
            userManager;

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

            if (request.File.Length == 0)
            {
                return Result<ProfileDto>.Failure(
                    ApiErrorCode.BadRequest,
                    "No file uploaded.");
            }

            if (request.File.Length > MaxFileSize)
            {
                return Result<ProfileDto>.Failure(
                    ApiErrorCode.BadRequest,
                    "Profile picture cannot exceed 2 MB.");
            }

            var extension =
                Path.GetExtension(request.File.FileName)
                    .ToLowerInvariant();

            if (!AllowedExtensions.Contains(extension))
            {
                return Result<ProfileDto>.Failure(
                    ApiErrorCode.BadRequest,
                    "Only JPG, PNG, and WEBP images are allowed.");
            }

            if (!AllowedContentTypes.Contains(request.File.ContentType))
            {
                return Result<ProfileDto>.Failure(
                    ApiErrorCode.BadRequest,
                    "Invalid image content type.");
            }

            if (!await HasValidImageSignature(request.File, extension))
            {
                return Result<ProfileDto>.Failure(
                    ApiErrorCode.BadRequest,
                    "Invalid image file.");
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

            var uploadFolder =
                Path.Combine(
                    request.WebRootPath,
                    "uploads",
                    "profile-pictures",
                    user.Id.ToString());

            Directory.CreateDirectory(uploadFolder);

            if (!string.IsNullOrWhiteSpace(user.ProfilePictureFileName))
            {
                var oldFilePath =
                    Path.Combine(uploadFolder, user.ProfilePictureFileName);

                if (File.Exists(oldFilePath))
                {
                    File.Delete(oldFilePath);
                }
            }

            var safeFileName =
                $"{Guid.NewGuid():N}{extension}";

            var filePath =
                Path.Combine(uploadFolder, safeFileName);

            await using (var stream = new FileStream(filePath, FileMode.Create))
            {
                await request.File.CopyToAsync(stream, cancellationToken);
            }

            user.ProfilePictureFileName = safeFileName;
            user.ProfilePictureUrl =
                $"/uploads/profile-pictures/{user.Id}/{safeFileName}";
            user.UpdatedAt = DateTime.UtcNow;

            var result =
                await _userManager.UpdateAsync(user);

            if (!result.Succeeded)
            {
                return Result<ProfileDto>.Failure(
                    ApiErrorCode.BadRequest,
                    "Could not update profile picture.",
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
    }
}