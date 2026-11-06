namespace MQHealth.Server.Infrastructure.Storage;

/// <summary>
/// Validates and stores profile pictures under
/// wwwroot/uploads/profile-pictures/{userId}/ with random file names.
/// </summary>
public class ProfilePictureStorage(IWebHostEnvironment environment)
{
    public const long MaxFileSize = 2 * 1024 * 1024;

    private static readonly string[] AllowedExtensions = [".jpg", ".jpeg", ".png", ".webp"];
    private static readonly string[] AllowedContentTypes = ["image/jpeg", "image/png", "image/webp"];

    private readonly string _webRootPath =
        environment.WebRootPath ?? Path.Combine(Directory.GetCurrentDirectory(), "wwwroot");

    /// <summary>Returns an error message, or null when the file is acceptable.</summary>
    public async Task<string?> ValidateAsync(IFormFile file)
    {
        if (file.Length == 0)
        {
            return "No file uploaded.";
        }

        if (file.Length > MaxFileSize)
        {
            return "Profile picture cannot exceed 2 MB.";
        }

        var extension = Path.GetExtension(file.FileName).ToLowerInvariant();

        if (!AllowedExtensions.Contains(extension))
        {
            return "Only JPG, PNG, and WEBP images are allowed.";
        }

        if (!AllowedContentTypes.Contains(file.ContentType))
        {
            return "Invalid image content type.";
        }

        return await HasValidImageSignature(file, extension)
            ? null
            : "Invalid image file.";
    }

    /// <summary>Saves the file and returns its new (random) file name.</summary>
    public async Task<string> SaveAsync(
        Guid userId,
        IFormFile file,
        CancellationToken cancellationToken)
    {
        var folder = UserFolder(userId);
        Directory.CreateDirectory(folder);

        var fileName = $"{Guid.NewGuid():N}{Path.GetExtension(file.FileName).ToLowerInvariant()}";

        await using var stream = new FileStream(Path.Combine(folder, fileName), FileMode.CreateNew);
        await file.CopyToAsync(stream, cancellationToken);

        return fileName;
    }

    public void Delete(Guid userId, string? fileName)
    {
        if (string.IsNullOrWhiteSpace(fileName))
        {
            return;
        }

        var path = Path.Combine(UserFolder(userId), Path.GetFileName(fileName));

        if (File.Exists(path))
        {
            File.Delete(path);
        }
    }

    public static string UrlFor(Guid userId, string fileName) =>
        $"/uploads/profile-pictures/{userId}/{fileName}";

    private string UserFolder(Guid userId) =>
        Path.Combine(_webRootPath, "uploads", "profile-pictures", userId.ToString());

    private static async Task<bool> HasValidImageSignature(IFormFile file, string extension)
    {
        var buffer = new byte[12];

        await using var stream = file.OpenReadStream();
        var bytesRead = await stream.ReadAsync(buffer.AsMemory(0, buffer.Length));

        if (bytesRead < 4)
        {
            return false;
        }

        return extension switch
        {
            ".jpg" or ".jpeg" =>
                buffer[0] == 0xFF && buffer[1] == 0xD8 && buffer[2] == 0xFF,

            ".png" =>
                bytesRead >= 8 &&
                buffer[0] == 0x89 && buffer[1] == 0x50 && buffer[2] == 0x4E && buffer[3] == 0x47 &&
                buffer[4] == 0x0D && buffer[5] == 0x0A && buffer[6] == 0x1A && buffer[7] == 0x0A,

            ".webp" =>
                bytesRead >= 12 &&
                buffer[0] == 0x52 && buffer[1] == 0x49 && buffer[2] == 0x46 && buffer[3] == 0x46 &&
                buffer[8] == 0x57 && buffer[9] == 0x45 && buffer[10] == 0x42 && buffer[11] == 0x50,

            _ => false
        };
    }
}
