using System.Collections.Concurrent;
using System.Reflection;
using FluentValidation;
using MediatR;
using MQHealth.Server.Application.Common;

namespace MQHealth.Server.Application.Behaviors;

/// <summary>
/// Runs every registered FluentValidation validator for a request before its
/// handler. Failures short-circuit into a Result&lt;T&gt; with status 422, so
/// handlers never see invalid input.
/// </summary>
public class ValidationBehavior<TRequest, TResponse>(
    IEnumerable<IValidator<TRequest>> validators)
        : IPipelineBehavior<TRequest, TResponse>
    where TRequest : notnull
{
    private static readonly ConcurrentDictionary<Type, MethodInfo?> FailureFactories = new();

    private readonly IValidator<TRequest>[] _validators = validators.ToArray();

    public async Task<TResponse> Handle(
        TRequest request,
        RequestHandlerDelegate<TResponse> next,
        CancellationToken cancellationToken)
    {
        if (_validators.Length == 0)
        {
            return await next();
        }

        var context = new ValidationContext<TRequest>(request);

        var results = await Task.WhenAll(
            _validators.Select(v => v.ValidateAsync(context, cancellationToken)));

        var errors = results
            .SelectMany(r => r.Errors)
            .Where(e => e != null)
            .Select(e => e.ErrorMessage)
            .Distinct()
            .ToList();

        if (errors.Count == 0)
        {
            return await next();
        }

        var factory = FailureFactories.GetOrAdd(typeof(TResponse), static type =>
            type.IsGenericType && type.GetGenericTypeDefinition() == typeof(Result<>)
                ? type.GetMethod(nameof(Result<object>.Failure), BindingFlags.Public | BindingFlags.Static)
                : null);

        if (factory == null)
        {
            throw new ValidationException(string.Join(" ", errors));
        }

        return (TResponse)factory.Invoke(null, [ApiErrorCode.ValidationError, errors[0], errors])!;
    }
}
