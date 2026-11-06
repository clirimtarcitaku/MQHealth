namespace MQHealth.Server.Application.DTOs;

public class DoctorProfileDto
{
    public string? Specialty { get; set; }
    public string? LicenseNumber { get; set; }
    public string? Biography { get; set; }
    public bool IsCompleted { get; set; }
}

public class PatientProfileDto
{
    public DateOnly? DateOfBirth { get; set; }
    public string? Gender { get; set; }
    public int? GenderValue { get; set; }
    public string? EmergencyContactName { get; set; }
    public string? EmergencyContactPhone { get; set; }
    public string? Mrn { get; set; }
    public bool IsCompleted { get; set; }
}
