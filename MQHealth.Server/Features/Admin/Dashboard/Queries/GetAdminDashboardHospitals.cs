using MediatR;
using Microsoft.EntityFrameworkCore;
using MQHealth.Server.Application.Common;
using MQHealth.Server.Application.DTOs;
using MQHealth.Server.Domain.Enums;
using MQHealth.Server.Infrastructure.Persistance;

namespace MQHealth.Server.Features.Admin.Dashboard.Queries;

public class GetAdminDashboardHospitals
{
    public class Query : IRequest<Result<PagedResult<AdminDashboardHospitalDto>>>
    {
        public string? Search { get; set; }
        public bool? IsActive { get; set; }
        public string? SortBy { get; set; }
        public string? SortDirection { get; set; }
        public int PageIndex { get; set; } = 0;
        public int PageSize { get; set; } = 20;
    }

    public class QueryHandler(AppDbContext context)
        : IRequestHandler<Query, Result<PagedResult<AdminDashboardHospitalDto>>>
    {
        private readonly AppDbContext _context = context;

        public async Task<Result<PagedResult<AdminDashboardHospitalDto>>> Handle(
            Query request,
            CancellationToken cancellationToken)
        {
            request.PageIndex = Math.Max(request.PageIndex, 0);
            request.PageSize = Math.Clamp(request.PageSize, 1, 100);

            var query = _context.Hospitals.AsNoTracking().AsQueryable();

            if (request.IsActive.HasValue)
                query = query.Where(h => h.IsActive == request.IsActive.Value);

            if (!string.IsNullOrWhiteSpace(request.Search))
            {
                var search = request.Search.Trim().ToLower();
                query = query.Where(h =>
                    h.Name.ToLower().Contains(search) ||
                    h.Code.ToLower().Contains(search) ||
                    (h.City != null && h.City.ToLower().Contains(search)) ||
                    (h.Country != null && h.Country.ToLower().Contains(search)));
            }

            var total = await query.CountAsync(cancellationToken);

            var projected = query.Select(h => new AdminDashboardHospitalDto
            {
                Id = h.Id,
                Name = h.Name,
                Code = h.Code,
                City = h.City,
                Country = h.Country,
                IsActive = h.IsActive,
                CreatedAt = h.CreatedAt,
                RoomCount = h.Rooms.Count,
                ActiveDoctorCount = h.CareAssignments
                    .Where(ca => ca.Status == CareAssignmentStatus.Active)
                    .Select(ca => ca.DoctorProfileId)
                    .Distinct()
                    .Count(),
                ActivePatientCount = h.CareAssignments
                    .Where(ca => ca.Status == CareAssignmentStatus.Active)
                    .Select(ca => ca.PatientProfileId)
                    .Distinct()
                    .Count(),
                MemberDoctorCount = h.UserHospitalMemberships
                    .Where(m => m.ApprovedAt != null && m.User.Role == UserRole.Doctor)
                    .Select(m => m.UserId)
                    .Distinct()
                    .Count(),
                MemberPatientCount = h.UserHospitalMemberships
                    .Where(m => m.ApprovedAt != null && m.User.Role == UserRole.Patient)
                    .Select(m => m.UserId)
                    .Distinct()
                    .Count(),
            });

            var descending = !string.Equals(
                request.SortDirection, "asc", StringComparison.OrdinalIgnoreCase);

            projected = request.SortBy?.Trim().ToLower() switch
            {
                "code" => descending
                    ? projected.OrderByDescending(x => x.Code)
                    : projected.OrderBy(x => x.Code),
                "city" => descending
                    ? projected.OrderByDescending(x => x.City)
                    : projected.OrderBy(x => x.City),
                "country" => descending
                    ? projected.OrderByDescending(x => x.Country)
                    : projected.OrderBy(x => x.Country),
                "isactive" => descending
                    ? projected.OrderByDescending(x => x.IsActive)
                    : projected.OrderBy(x => x.IsActive),
                "roomcount" => descending
                    ? projected.OrderByDescending(x => x.RoomCount)
                    : projected.OrderBy(x => x.RoomCount),
                "activedoctorcount" => descending
                    ? projected.OrderByDescending(x => x.ActiveDoctorCount)
                    : projected.OrderBy(x => x.ActiveDoctorCount),
                "activepatientcount" => descending
                    ? projected.OrderByDescending(x => x.ActivePatientCount)
                    : projected.OrderBy(x => x.ActivePatientCount),
                "memberdoctorcount" => descending
                    ? projected.OrderByDescending(x => x.MemberDoctorCount)
                    : projected.OrderBy(x => x.MemberDoctorCount),
                "memberpatientcount" => descending
                    ? projected.OrderByDescending(x => x.MemberPatientCount)
                    : projected.OrderBy(x => x.MemberPatientCount),
                "createdat" => descending
                    ? projected.OrderByDescending(x => x.CreatedAt)
                    : projected.OrderBy(x => x.CreatedAt),
                _ => descending
                    ? projected.OrderByDescending(x => x.Name)
                    : projected.OrderBy(x => x.Name),
            };

            var items = await projected
                .Skip(request.PageIndex * request.PageSize)
                .Take(request.PageSize)
                .ToListAsync(cancellationToken);

            return Result<PagedResult<AdminDashboardHospitalDto>>.Success(new PagedResult<AdminDashboardHospitalDto>
            {
                Items = items,
                TotalCount = total,
                PageIndex = request.PageIndex,
                PageSize = request.PageSize
            });
        }
    }
}
