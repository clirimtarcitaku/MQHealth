namespace MQHealth.Server.Application.Common;

public enum ApiErrorCode
{
    BadRequest = 400,
    Unauthorized = 401,
    Forbidden = 403,
    NotFound = 404,
    Conflict = 409,
    TooManyRequests = 429,
    ValidationError = 422,
    InternalServerError = 500
}