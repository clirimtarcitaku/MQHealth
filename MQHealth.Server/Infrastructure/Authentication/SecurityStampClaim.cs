namespace MQHealth.Server.Infrastructure.Authentication;

/// <summary>
/// Claim carrying the user's Identity security stamp. Access tokens whose
/// stamp no longer matches the database are rejected, so a password change
/// or reset ends existing sessions without waiting for the token to expire.
/// </summary>
public static class SecurityStampClaim
{
    public const string Type = "stamp";
}
