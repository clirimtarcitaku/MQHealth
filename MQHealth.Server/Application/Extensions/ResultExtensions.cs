using Microsoft.AspNetCore.Mvc;
using MQHealth.Server.Application.Common;

namespace MQHealth.Server.Application.Extensions;

public static class ResultExtensions
{
    /// <summary>
    /// Every endpoint returns the Result envelope with its real HTTP status,
    /// so clients can rely on both the status code and the body.
    /// </summary>
    public static IActionResult ToActionResult<T>(
        this ControllerBase controller,
        Result<T> result)
    {
        return controller.StatusCode(result.StatusCode, result);
    }
}
