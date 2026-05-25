using MQHealth.Server.Domain.Entities;

namespace MQHealth.Server.Infrastructure.Authentication;

public interface IJwtService
{
    string GenerateTokenAsync(User user, IList<string> roles);
}
