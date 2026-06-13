using Microsoft.AspNetCore.Mvc;
using MQHealth.Server.Application.Common;

namespace MQHealth.Server.Application.Extensions;

public static class ResultExtensions
{
    public static IActionResult ToActionResult<T>(
        this ControllerBase controller,
        Result<T> result)
    {
        if (result.IsSuccess)
        {
            return controller.Ok(result.Value);
        }

        return result.StatusCode switch
        {
            StatusCodes.Status400BadRequest =>
                controller.BadRequest(result.Error),

            StatusCodes.Status401Unauthorized =>
                controller.Unauthorized(result.Error),

            StatusCodes.Status403Forbidden =>
                controller.StatusCode(
                    StatusCodes.Status403Forbidden,
                    result.Error),

            StatusCodes.Status404NotFound =>
                controller.NotFound(result.Error),

            StatusCodes.Status409Conflict =>
                controller.Conflict(result.Error),

            StatusCodes.Status422UnprocessableEntity =>
                controller.UnprocessableEntity(result.Error),

            _ =>
                controller.StatusCode(
                    result.StatusCode,
                    result.Error)
        };
    }
}