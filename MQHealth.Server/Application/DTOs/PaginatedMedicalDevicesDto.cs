namespace MQHealth.Server.Application.DTOs;

public class PaginatedMedicalDevicesDto
{
    public List<MedicalDeviceDto> Items { get; set; } = [];
    public int TotalCount { get; set; }
    public int PageIndex { get; set; }
    public int PageSize { get; set; }
    public bool HasNextPage { get; set; }
    public bool HasPreviousPage { get; set; }
}
