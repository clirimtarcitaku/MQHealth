using MediatR;
using Microsoft.EntityFrameworkCore;
using MQHealth.Server.Application.Common;
using MQHealth.Server.Application.DTOs;
using MQHealth.Server.Domain.Enums;
using MQHealth.Server.Infrastructure.Persistance;

namespace MQHealth.Server.Features.Admin.Dashboard.Queries;

public class GetAdminDashboardDoctors
{
    public class Query : IRequest<Result<PagedResult<AdminDashboardDoctorDto>>>
    {
        public string? Search { get; set; }
        public Guid? HospitalId { get; set; }
        public string? Specialty { get; set; }
        public string? SortBy { get; set; }
        public string? SortDirection { get; set; }
        public int PageIndex { get; set; } = 0;
        public int PageSize { get; set; } = 20;
    }

    public class QueryHandler(AppDbContext context)
        : IRequestHandler<Query, Result<PagedResult<AdminDashboardDoctorDto>>>
    {
        private readonly AppDbContext _context = context;

        public async Task<Result<PagedResult<AdminDashboardDoctorDto>>> Handle(
            Query request,
            CancellationToken cancellationToken)
        {
            request.PageIndex = Math.Max(request.PageIndex, 0);
            request.PageSize = Math.Clamp(request.PageSize, 1, 100);

            var query = _context.DoctorProfiles.AsNoTracking().AsQueryable();

            if (request.HospitalId.HasValue)
            {
                var hospitalId = request.HospitalId.Value;
                query = query.Where(d =>
                    d.CareAssignments.Any(ca => ca.HospitalId == hospitalId) ||
                    d.User.HospitalMemberships.Any(m => m.HospitalId == hospitalId));
            }

            if (!string.IsNullOrWhiteSpace(request.Specialty))
            {
                var specialty = request.Specialty.Trim().ToLower();
                query = query.Where(d => d.Specialty != null && d.Specialty.ToLower().Contains(specialty));
            }

            if (!string.IsNullOrWhiteSpace(request.Search))
            {
                var search = request.Search.Trim().ToLower();
                query = query.Where(d =>
                    (d.User.FirstName + " " + d.User.LastName).ToLower().Contains(search) ||
                    (d.User.Email != null && d.User.Email.ToLower().Contains(search)) ||
                    (d.LicenseNumber != null && d.LicenseNumber.ToLower().Contains(search)));
            }

            var total = await query.CountAsync(cancellationToken);

            var projected = query.Select(d => new AdminDashboardDoctorDto
            {
                Id = d.Id,
                UserId = d.UserId,
                FullName = d.User.FirstName + " " + d.User.LastName,
                Email = d.User.Email,
                Specialty = d.Specialty,
                LicenseNumber = d.LicenseNumber,
                CreatedAt = d.CreatedAt,
                ActivePatientCount = d.CareAssignments
                    .Where(ca => ca.Status == CareAssignmentStatus.Active)
                    .Select(ca => ca.PatientProfileId)
                    .Distinct()
                    .Count()
            });

            var descending = !string.Equals(
                request.SortDirection, "asc", StringComparison.OrdinalIgnoreCase);

            projected = request.SortBy?.Trim().ToLower() switch
            {
                "specialty" => descending
                    ? projected.OrderByDescending(x => x.Specialty)
                    : projected.OrderBy(x => x.Specialty),
                "activepatientcount" => descending
                    ? projected.OrderByDescending(x => x.ActivePatientCount)
                    : projected.OrderBy(x => x.ActivePatientCount),
                "createdat" => descending
                    ? projected.OrderByDescending(x => x.CreatedAt)
                    : projected.OrderBy(x => x.CreatedAt),
                _ => descending
                    ? projected.OrderByDescending(x => x.FullName)
                    : projected.OrderBy(x => x.FullName),
            };

            var items = await projected
                .Skip(request.PageIndex * request.PageSize)
                .Take(request.PageSize)
                .ToListAsync(cancellationToken);

            await DashboardHospitalRefLoader.AttachDoctorHospitalsAsync(_context, items, cancellationToken);

            return Result<PagedResult<AdminDashboardDoctorDto>>.Success(new PagedResult<AdminDashboardDoctorDto>
            {
                Items = items,
                TotalCount = total,
                PageIndex = request.PageIndex,
                PageSize = request.PageSize
            });
        }
    }
}

internal static class DashboardHospitalRefLoader
{
    public static async Task AttachDoctorHospitalsAsync(
        AppDbContext context,
        List<AdminDashboardDoctorDto> items,
        CancellationToken cancellationToken)
    {
        if (items.Count == 0) return;

        var doctorIds = items.Select(x => x.Id).ToList();
        var userIds = items.Select(x => x.UserId).ToList();

        var assignmentHospitals = await context.CareAssignments
            .AsNoTracking()
            .Where(ca => doctorIds.Contains(ca.DoctorProfileId) && ca.Status == CareAssignmentStatus.Active)
            .Select(ca => new { ca.DoctorProfileId, ca.HospitalId, ca.Hospital.Name })
            .Distinct()
            .ToListAsync(cancellationToken);

        var membershipHospitals = await context.UserHospitalMemberships
            .AsNoTracking()
            .Where(m => userIds.Contains(m.UserId) && m.ApprovedAt != null)
            .Select(m => new { m.UserId, m.HospitalId, m.Hospital.Name })
            .Distinct()
            .ToListAsync(cancellationToken);

        foreach (var item in items)
        {
            item.AssignmentHospitals = assignmentHospitals
                .Where(x => x.DoctorProfileId == item.Id)
                .Select(x => new AdminDashboardHospitalRefDto { Id = x.HospitalId, Name = x.Name })
                .DistinctBy(x => x.Id)
                .ToList();

            item.MembershipHospitals = membershipHospitals
                .Where(x => x.UserId == item.UserId)
                .Select(x => new AdminDashboardHospitalRefDto { Id = x.HospitalId, Name = x.Name })
                .DistinctBy(x => x.Id)
                .ToList();
        }
    }

    public static async Task AttachPatientHospitalsAsync(
        AppDbContext context,
        List<AdminDashboardPatientDto> items,
        CancellationToken cancellationToken)
    {
        if (items.Count == 0) return;

        var patientIds = items.Select(x => x.Id).ToList();
        var userIds = items.Select(x => x.UserId).ToList();

        var assignmentHospitals = await context.CareAssignments
            .AsNoTracking()
            .Where(ca => patientIds.Contains(ca.PatientProfileId) && ca.Status == CareAssignmentStatus.Active)
            .Select(ca => new { ca.PatientProfileId, ca.HospitalId, ca.Hospital.Name })
            .Distinct()
            .ToListAsync(cancellationToken);

        var membershipHospitals = await context.UserHospitalMemberships
            .AsNoTracking()
            .Where(m => userIds.Contains(m.UserId) && m.ApprovedAt != null)
            .Select(m => new { m.UserId, m.HospitalId, m.Hospital.Name })
            .Distinct()
            .ToListAsync(cancellationToken);

        foreach (var item in items)
        {
            item.AssignmentHospitals = assignmentHospitals
                .Where(x => x.PatientProfileId == item.Id)
                .Select(x => new AdminDashboardHospitalRefDto { Id = x.HospitalId, Name = x.Name })
                .DistinctBy(x => x.Id)
                .ToList();

            item.MembershipHospitals = membershipHospitals
                .Where(x => x.UserId == item.UserId)
                .Select(x => new AdminDashboardHospitalRefDto { Id = x.HospitalId, Name = x.Name })
                .DistinctBy(x => x.Id)
                .ToList();
        }
    }
}
