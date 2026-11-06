using Microsoft.IdentityModel.Tokens;
using MQHealth.Server.Domain.Entities;
using System.IdentityModel.Tokens.Jwt;
using System.Security.Claims;
using System.Text;

namespace MQHealth.Server.Infrastructure.Authentication.Implementation;

public class JwtService(IConfiguration configuration) : IJwtService
{
    private readonly IConfiguration _configuration = configuration;

    public string GenerateTokenAsync(User user, IList<string> roles)
    {
        var jwtSettings = _configuration.GetSection("Jwt");

        var claims = new List<Claim>
        {
            new(JwtRegisteredClaimNames.Sub, user.Id.ToString()),
            new(ClaimTypes.NameIdentifier, user.Id.ToString()),
            new(JwtRegisteredClaimNames.Email, user.Email!),
            new(ClaimTypes.Email, user.Email!),
            new(ClaimTypes.Name, user.FirstName),
            new(ClaimTypes.Surname, user.LastName)
        };

        claims.AddRange(
            roles.Select(role => new Claim(ClaimTypes.Role, role)));

        if (!string.IsNullOrEmpty(user.SecurityStamp))
        {
            claims.Add(new Claim(SecurityStampClaim.Type, user.SecurityStamp));
        }

        if (user.MustChangePassword)
        {
            claims.Add(new Claim(PasswordChangeClaim.Type, "true"));
        }

        var key =
            new SymmetricSecurityKey(
                Encoding.UTF8.GetBytes(jwtSettings["Key"]!));

        var credentials =
            new SigningCredentials(
                key,
                SecurityAlgorithms.HmacSha256);

        var expireMinutes =
            jwtSettings.GetValue<int?>("ExpireMinutes") ?? 60;

        var token =
            new JwtSecurityToken(
                issuer: jwtSettings["Issuer"],
                audience: jwtSettings["Audience"],
                claims: claims,
                expires: DateTime.UtcNow.AddMinutes(expireMinutes),
                signingCredentials: credentials
            );

        return new JwtSecurityTokenHandler().WriteToken(token);
    }
}