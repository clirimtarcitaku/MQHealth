namespace MQHealth.Server.Application.DTOs;

public class AdminDashboardDoctorDto
{
    public Guid Id { get; set; }
    public Guid UserId { get; set; }
    public string FullName { get; set; } = string.Empty;
    public string? Email { get; set; }
    public string? Specialty { get; set; }
    public string? LicenseNumber { get; set; }
    public int ActivePatientCount { get; set; }
    public List<AdminDashboardHospitalRefDto> AssignmentHospitals { get; set; } = [];
    public List<AdminDashboardHospitalRefDto> MembershipHospitals { get; set; } = [];
    public DateTime CreatedAt { get; set; }
}

public class PaginatedAdminDashboardDoctorsDto
{
    public List<AdminDashboardDoctorDto> Items { get; set; } = [];
    public int TotalCount { get; set; }
    public int PageIndex { get; set; }
    public int PageSize { get; set; }
}

public class AdminDashboardDoctorsSummaryDto
{
    public int TotalDoctors { get; set; }
    public int DoctorsWithActivePatients { get; set; }
    public int TotalActiveAssignments { get; set; }
}
