namespace MQHealth.Server.Application.DTOs;

public class AdminDashboardHospitalDto
{
    public Guid Id { get; set; }
    public string Name { get; set; } = string.Empty;
    public string Code { get; set; } = string.Empty;
    public string? City { get; set; }
    public string? Country { get; set; }
    public bool IsActive { get; set; }
    public int RoomCount { get; set; }
    public int ActiveDoctorCount { get; set; }
    public int MemberDoctorCount { get; set; }
    public int ActivePatientCount { get; set; }
    public int MemberPatientCount { get; set; }
    public DateTime CreatedAt { get; set; }
}

public class PaginatedAdminDashboardHospitalsDto
{
    public List<AdminDashboardHospitalDto> Items { get; set; } = [];
    public int TotalCount { get; set; }
    public int PageIndex { get; set; }
    public int PageSize { get; set; }
}

public class AdminDashboardHospitalsSummaryDto
{
    public int TotalHospitals { get; set; }
    public int ActiveHospitals { get; set; }
    public int TotalRooms { get; set; }
    public int TotalActiveCareAssignments { get; set; }
}
