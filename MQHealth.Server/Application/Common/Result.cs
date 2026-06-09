namespace MQHealth.Server.Application.Common;

public class Result<T>
{
    public bool IsSuccess { get; private set; }

    public T? Value { get; private set; }

    public ApiError? Error { get; private set; }

    public int StatusCode { get; private set; }

    public static Result<T> Success(T value)
    {
        return new Result<T>
        {
            IsSuccess = true,
            Value = value,
            StatusCode = StatusCodes.Status200OK
        };
    }

    public static Result<T> Failure(
        ApiErrorCode code,
        string message,
        List<string>? errors = null)
    {
        var statusCode = (int)code;

        return new Result<T>
        {
            IsSuccess = false,
            StatusCode = statusCode,
            Error = new ApiError
            {
                Code = statusCode,
                Message = message,
                Errors = errors ?? []
            }
        };
    }
}