namespace MQHealth.Server.Application.DTOs;

/// <summary>
/// DTO for paginated patient health metrics
/// </summary>
public class PaginatedPatientHealthMetricsDto
{
    public List<PatientHealthMetricDto> Items { get; set; } = [];
    public int TotalCount { get; set; }
    public int PageIndex { get; set; }
    public int PageSize { get; set; }
    public bool HasNextPage { get; set; }
    public bool HasPreviousPage { get; set; }
}
