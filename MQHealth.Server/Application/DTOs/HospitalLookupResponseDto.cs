namespace MQHealth.Server.Application.DTOs;

public class HospitalLookupResponseDto
{
    public required List<HospitalLookupDto> Hospitals { get; set; }
    public required List<string> AvailableNames { get; set; }
    public required int TotalCount { get; set; }
}
