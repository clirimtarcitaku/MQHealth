namespace MQHealth.Server.Application.DTOs;

public class AdminDashboardPatientDto
{
    public Guid Id { get; set; }
    public Guid UserId { get; set; }
    public string FullName { get; set; } = string.Empty;
    public string? Email { get; set; }
    public string? Mrn { get; set; }
    public string? Csn { get; set; }
    public DateOnly? DateOfBirth { get; set; }
    public string? Gender { get; set; }
    public int ActiveDoctorCount { get; set; }
    public List<AdminDashboardHospitalRefDto> AssignmentHospitals { get; set; } = [];
    public List<AdminDashboardHospitalRefDto> MembershipHospitals { get; set; } = [];
    public DateTime CreatedAt { get; set; }
}

public class PaginatedAdminDashboardPatientsDto
{
    public List<AdminDashboardPatientDto> Items { get; set; } = [];
    public int TotalCount { get; set; }
    public int PageIndex { get; set; }
    public int PageSize { get; set; }
}

public class AdminDashboardPatientsSummaryDto
{
    public int TotalPatients { get; set; }
    public int PatientsWithActiveDoctor { get; set; }
    public int TotalActiveAssignments { get; set; }
}
