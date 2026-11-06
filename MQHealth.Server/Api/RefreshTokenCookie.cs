namespace MQHealth.Server.Api;

/// <summary>
/// The refresh token lives in an HttpOnly cookie scoped to the auth endpoints.
/// </summary>
public static class RefreshTokenCookie
{
    public const string Name = "refreshToken";
    private const string Path = "/api/auth";

    public static void Append(HttpResponse response, string refreshToken, int expireDays)
    {
        response.Cookies.Append(
            Name,
            refreshToken,
            new CookieOptions
            {
                HttpOnly = true,
                Secure = true,
                SameSite = SameSiteMode.Strict,
                Path = Path,
                IsEssential = true,
                Expires = DateTimeOffset.UtcNow.AddDays(expireDays)
            });
    }

    public static void Delete(HttpResponse response)
    {
        response.Cookies.Delete(
            Name,
            new CookieOptions
            {
                Path = Path,
                Secure = true,
                SameSite = SameSiteMode.Strict
            });
    }

    public static int ExpireDays(IConfiguration configuration) =>
        configuration.GetValue<int?>("Jwt:RefreshTokenExpireDays") ?? 14;
}
