namespace MQHealth.Server.Application.DTOs;

public class HospitalLookupDto
{
    public required Guid Id { get; set; }
    public required string Name { get; set; }
    public required string Code { get; set; }
}
