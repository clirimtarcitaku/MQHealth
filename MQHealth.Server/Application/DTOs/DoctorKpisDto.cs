namespace MQHealth.Server.Application.DTOs;

/// <summary>
/// Aggregate KPIs across one or more assigned patients for a doctor
/// </summary>
public class DoctorKpisDto
{
    // --- Averages across the selected date range ---
    public decimal? AverageHeartRateBpm { get; set; }
    public decimal? AverageBodyTemperatureCelsius { get; set; }

    // --- Extremes ---
    public int? MinHeartRateBpm { get; set; }
    public int? MaxHeartRateBpm { get; set; }
    public decimal? MinBodyTemperatureCelsius { get; set; }
    public decimal? MaxBodyTemperatureCelsius { get; set; }

    // --- Last readings (only meaningful when single patient is selected) ---
    public int? LastHeartRateBpm { get; set; }
    public DateTime? LastHeartRateReadingAt { get; set; }
    public decimal? LastBodyTemperatureCelsius { get; set; }
    public DateTime? LastTemperatureReadingAt { get; set; }

    // --- Live state (only when single patient selected) ---
    public int? LiveHeartRateBpm { get; set; }
    public decimal? LiveBodyTemperatureCelsius { get; set; }
    public DateTime? LiveMeasuredAt { get; set; }

    // --- Counts ---
    public int TotalReadingsCount { get; set; }
    public int PatientCount { get; set; }

    // --- Date range echo ---
    public DateTime DateRangeFrom { get; set; }
    public DateTime DateRangeTo { get; set; }
}
