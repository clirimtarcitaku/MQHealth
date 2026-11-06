using Microsoft.AspNetCore.Diagnostics;
using Microsoft.EntityFrameworkCore;
using Npgsql;

namespace MQHealth.Server.Application.Common;

/// <summary>
/// Turns unhandled exceptions into the same Result envelope every endpoint
/// returns, so the client always gets a readable message instead of an
/// empty 500.
/// </summary>
public class GlobalExceptionHandler(ILogger<GlobalExceptionHandler> logger)
    : IExceptionHandler
{
    public async ValueTask<bool> TryHandleAsync(
        HttpContext httpContext,
        Exception exception,
        CancellationToken cancellationToken)
    {
        var result = exception switch
        {
            DbUpdateException { InnerException: PostgresException pg }
                when pg.SqlState == PostgresErrorCodes.ForeignKeyViolation =>
                Result<object>.Failure(
                    ApiErrorCode.Conflict,
                    "This record is still referenced by other data and cannot be changed or removed."),

            DbUpdateException { InnerException: PostgresException pg }
                when pg.SqlState == PostgresErrorCodes.UniqueViolation =>
                Result<object>.Failure(
                    ApiErrorCode.Conflict,
                    "A record with the same unique value already exists."),

            OperationCanceledException when httpContext.RequestAborted.IsCancellationRequested =>
                null,

            _ => Result<object>.Failure(
                ApiErrorCode.InternalServerError,
                "An unexpected error occurred.")
        };

        if (result == null)
        {
            return true;
        }

        if (result.StatusCode >= 500)
        {
            logger.LogError(exception, "Unhandled exception for {Path}", httpContext.Request.Path);
        }
        else
        {
            logger.LogWarning(exception, "Database constraint violation for {Path}", httpContext.Request.Path);
        }

        httpContext.Response.StatusCode = result.StatusCode;
        await httpContext.Response.WriteAsJsonAsync(result, cancellationToken);

        return true;
    }
}
