using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Mvc.Filters;
using MQHealth.Server.Application.Common;
using MQHealth.Server.Infrastructure.Authentication;

namespace MQHealth.Server.Api.Filters;

/// <summary>
/// Marks an endpoint as reachable by a user who still has to replace the
/// temporary password an admin gave them.
/// </summary>
[AttributeUsage(AttributeTargets.Class | AttributeTargets.Method)]
public sealed class AllowWhilePasswordChangeRequiredAttribute : Attribute;

/// <summary>
/// Blocks every other endpoint for tokens carrying the password-change claim.
/// </summary>
public sealed class PasswordChangeRequiredFilter : IAuthorizationFilter
{
    public void OnAuthorization(AuthorizationFilterContext context)
    {
        if (!context.HttpContext.User.HasClaim(PasswordChangeClaim.Type, "true"))
        {
            return;
        }

        var allowed = context.ActionDescriptor.EndpointMetadata
            .OfType<AllowWhilePasswordChangeRequiredAttribute>()
            .Any();

        if (allowed)
        {
            return;
        }

        context.Result = new ObjectResult(
            Result<object>.Failure(
                ApiErrorCode.Forbidden,
                "You must change your temporary password first."))
        {
            StatusCode = StatusCodes.Status403Forbidden
        };
    }
}
