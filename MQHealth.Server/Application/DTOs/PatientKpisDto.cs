namespace MQHealth.Server.Application.DTOs;

/// <summary>
/// DTO for patient KPIs (last readings and averages over a date range)
/// </summary>
public class PatientKpisDto
{
    /// <summary>
    /// Last recorded heart rate in BPM with timestamp
    /// </summary>
    public int? LastHeartRateBpm { get; set; }
    public DateTime? LastHeartRateReadingAt { get; set; }

    /// <summary>
    /// Last recorded body temperature in Celsius with timestamp
    /// </summary>
    public decimal? LastBodyTemperatureCelsius { get; set; }
    public DateTime? LastTemperatureReadingAt { get; set; }

    /// <summary>
    /// Average heart rate (BPM) for the selected date range
    /// </summary>
    public decimal? AverageHeartRateBpm { get; set; }

    /// <summary>
    /// Average body temperature (Celsius) for the selected date range
    /// </summary>
    public decimal? AverageBodyTemperatureCelsius { get; set; }

    /// <summary>
    /// Count of readings included in the averages
    /// </summary>
    public int TotalReadingsCount { get; set; }

    /// <summary>
    /// Date range used for the calculation
    /// </summary>
    public DateTime DateRangeFrom { get; set; }
    public DateTime DateRangeTo { get; set; }
}
