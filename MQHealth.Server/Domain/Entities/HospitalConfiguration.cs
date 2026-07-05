namespace MQHealth.Server.Domain.Entities;

public class HospitalConfiguration : IEntity<Guid>
{
    public Guid Id { get; set; }

    public Guid HospitalId { get; set; }
    public Hospital Hospital { get; set; } = null!;

    public bool AllowSelfRegistration { get; set; } = true;
    public bool RequireAdminApproval { get; set; } = true;
    public bool IsPubliclyVisible { get; set; } = true;
    public bool AllowPatientDoctorSelectionRequest { get; set; } = false;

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

    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
    public DateTime UpdatedAt { get; set; } = DateTime.UtcNow;
}