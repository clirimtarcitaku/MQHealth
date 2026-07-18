namespace MQHealth.Server.Application.DTOs;

/// <summary>
/// A patient assigned to a doctor — used for filter dropdowns and patient lists
/// </summary>
public class DoctorPatientDto
{
    public Guid PatientProfileId { get; set; }
    public Guid UserId { get; set; }
    public string FullName { get; set; } = string.Empty;
    public string? Mrn { get; set; }
    public Guid HospitalId { get; set; }
    public string HospitalName { get; set; } = string.Empty;
    public string AssignmentStatus { get; set; } = string.Empty;
    public DateTime AssignedAt { get; set; }
}
