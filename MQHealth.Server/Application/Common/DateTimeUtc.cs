namespace MQHealth.Server.Application.Common;

public static class DateTimeUtc
{
    /// <summary>
    /// Normalizes a bound DateTime to UTC. ASP.NET binds "...Z" query values
    /// as Local (already shifted to server time), so they must be converted
    /// back rather than relabelled with SpecifyKind.
    /// </summary>
    public static DateTime ToUtc(DateTime value) => value.Kind switch
    {
        DateTimeKind.Utc => value,
        DateTimeKind.Local => value.ToUniversalTime(),
        _ => DateTime.SpecifyKind(value, DateTimeKind.Utc)
    };

    public static DateTime? ToUtc(DateTime? value) =>
        value.HasValue ? ToUtc(value.Value) : null;
}
