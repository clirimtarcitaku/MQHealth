namespace MQHealth.Server.Infrastructure.Authentication;

/// <summary>
/// Claim added to access tokens of users who still have to replace the
/// temporary password an admin gave them.
/// </summary>
public static class PasswordChangeClaim
{
    public const string Type = "pwd_change";
}
