using System.Security.Claims;
using MediatR;
using MQHealth.Server.Application.Common;
using MQHealth.Server.Domain.Entities;
using MQHealth.Server.Infrastructure.Persistance;

namespace MQHealth.Server.Application.Behaviors;

/// <summary>
/// Writes an audit entry for every <see cref="IAuditable"/> request, after it
/// ran (including when validation rejected it or it threw). The entry is saved
/// through its own DbContext so it never commits a handler's pending changes,
/// and a failure to write it never fails the request.
/// </summary>
public class AuditBehavior<TRequest, TResponse>(
    IHttpContextAccessor httpContextAccessor,
    IServiceScopeFactory scopeFactory,
    ILogger<AuditBehavior<TRequest, TResponse>> logger)
        : IPipelineBehavior<TRequest, TResponse>
    where TRequest : notnull
{
    public async Task<TResponse> Handle(
        TRequest request,
        RequestHandlerDelegate<TResponse> next,
        CancellationToken cancellationToken)
    {
        if (request is not IAuditable auditable)
        {
            return await next();
        }

        try
        {
            var response = await next();

            var status = response as IResultStatus;
            await WriteAsync(auditable, status?.IsSuccess ?? true, status?.StatusCode ?? StatusCodes.Status200OK);

            return response;
        }
        catch
        {
            await WriteAsync(auditable, false, StatusCodes.Status500InternalServerError);
            throw;
        }
    }

    private async Task WriteAsync(IAuditable request, bool succeeded, int statusCode)
    {
        try
        {
            var user = httpContextAccessor.HttpContext?.User;

            await using var scope = scopeFactory.CreateAsyncScope();
            var dbContext = scope.ServiceProvider.GetRequiredService<AppDbContext>();

            dbContext.AuditLogs.Add(new AuditLog
            {
                Id = Guid.NewGuid(),
                UserId = Guid.TryParse(user?.FindFirstValue(ClaimTypes.NameIdentifier), out var userId)
                    ? userId
                    : null,
                // "GetDoctorMetrics.Query" -> "GetDoctorMetrics"
                Action = typeof(TRequest).DeclaringType?.Name ?? typeof(TRequest).Name,
                TargetId = request.AuditTargetId,
                Succeeded = succeeded,
                StatusCode = statusCode,
                OccurredAt = DateTime.UtcNow
            });

            await dbContext.SaveChangesAsync(CancellationToken.None);
        }
        catch (Exception ex)
        {
            logger.LogError(ex, "Could not write audit entry for {Request}.", typeof(TRequest).Name);
        }
    }
}
