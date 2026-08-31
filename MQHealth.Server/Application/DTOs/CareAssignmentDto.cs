namespace MQHealth.Server.Application.DTOs;

public class CareAssignmentDto
{
    public Guid Id { get; set; }

    public Guid DoctorProfileId { get; set; }
    public string DoctorFullName { get; set; } = string.Empty;
    public string? DoctorSpecialty { get; set; }

    public Guid PatientProfileId { get; set; }
    public string PatientFullName { get; set; } = string.Empty;
    public string? PatientMrn { get; set; }

    public Guid HospitalId { get; set; }
    public string HospitalName { get; set; } = string.Empty;

    public string Status { get; set; } = string.Empty;
    public DateTime AssignedAt { get; set; }
    public DateTime? EndedAt { get; set; }
    public string? Notes { get; set; }

    public Guid? AssignedByUserId { get; set; }
    public string? AssignedByFullName { get; set; }
}

public class AssignablePersonDto
{
    public Guid ProfileId { get; set; }
    public Guid UserId { get; set; }
    public string FullName { get; set; } = string.Empty;
    public string? Extra { get; set; }
}

public class PaginatedCareAssignmentsDto
{
    public List<CareAssignmentDto> Items { get; set; } = [];
    public int TotalCount { get; set; }
    public int PageIndex { get; set; }
    public int PageSize { get; set; }
}
