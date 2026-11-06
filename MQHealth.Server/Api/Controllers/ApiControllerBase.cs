using System.Security.Claims;
using Microsoft.AspNetCore.Mvc;

namespace MQHealth.Server.Api.Controllers;

public abstract class ApiControllerBase : ControllerBase
{
    /// <summary>
    /// The signed-in user's id. Only for [Authorize] endpoints: token
    /// validation already rejects tokens without a valid user id.
    /// </summary>
    protected Guid CurrentUserId =>
        Guid.TryParse(User.FindFirstValue(ClaimTypes.NameIdentifier), out var userId)
            ? userId
            : throw new InvalidOperationException("No authenticated user on this request.");
}
