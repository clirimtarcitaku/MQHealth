namespace MQHealth.Server.Application.DTOs;

public class HospitalConfigurationDto
{
    public Guid Id { get; set; }
    public bool AllowSelfRegistration { get; set; }
    public bool RequireAdminApproval { get; set; }
    public bool IsPubliclyVisible { get; set; }
    public bool AllowPatientDoctorSelectionRequest { get; set; }
    public int NumberOfRooms { get; set; }
    public int NumberOfFloors { get; set; }
    public int BedCapacity { get; set; }
    public string? FacilityType { get; set; }
    public string? WebsiteUrl { get; set; }
    public string? LogoUrl { get; set; }
    public string? PrimaryColor { get; set; }
    public string? SecondaryColor { get; set; }
    public string? WorkingHours { get; set; }
    public string? EmergencyContactNumber { get; set; }
    public string? Description { get; set; }
    public string? TermsAndConditionsUrl { get; set; }
    public string? PrivacyPolicyUrl { get; set; }
}