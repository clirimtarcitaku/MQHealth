using MediatR;
using Microsoft.EntityFrameworkCore;
using MQHealth.Server.Application.Common;
using MQHealth.Server.Application.DTOs;
using MQHealth.Server.Domain.Enums;
using MQHealth.Server.Infrastructure.Persistance;

namespace MQHealth.Server.Features.Admin.Dashboard.Queries;

public class GetAdminDashboardPatients
{
    public class Query : IRequest<Result<PagedResult<AdminDashboardPatientDto>>>
    {
        public string? Search { get; set; }
        public Guid? HospitalId { get; set; }
        public Gender? Gender { get; set; }
        public string? SortBy { get; set; }
        public string? SortDirection { get; set; }
        public int PageIndex { get; set; } = 0;
        public int PageSize { get; set; } = 20;
    }

    public class QueryHandler(AppDbContext context)
        : IRequestHandler<Query, Result<PagedResult<AdminDashboardPatientDto>>>
    {
        private readonly AppDbContext _context = context;

        public async Task<Result<PagedResult<AdminDashboardPatientDto>>> Handle(
            Query request,
            CancellationToken cancellationToken)
        {
            request.PageIndex = Math.Max(request.PageIndex, 0);
            request.PageSize = Math.Clamp(request.PageSize, 1, 100);

            var query = _context.PatientProfiles.AsNoTracking().AsQueryable();

            if (request.HospitalId.HasValue)
            {
                var hospitalId = request.HospitalId.Value;
                query = query.Where(p =>
                    p.CareAssignments.Any(ca => ca.HospitalId == hospitalId) ||
                    p.User.HospitalMemberships.Any(m => m.HospitalId == hospitalId));
            }

            if (request.Gender.HasValue)
                query = query.Where(p => p.Gender == request.Gender.Value);

            if (!string.IsNullOrWhiteSpace(request.Search))
            {
                var search = request.Search.Trim().ToLower();
                query = query.Where(p =>
                    (p.User.FirstName + " " + p.User.LastName).ToLower().Contains(search) ||
                    (p.Mrn != null && p.Mrn.ToLower().Contains(search)) ||
                    (p.Csn != null && p.Csn.ToLower().Contains(search)));
            }

            var total = await query.CountAsync(cancellationToken);

            var projected = query.Select(p => new AdminDashboardPatientDto
            {
                Id = p.Id,
                UserId = p.UserId,
                FullName = p.User.FirstName + " " + p.User.LastName,
                Email = p.User.Email,
                Mrn = p.Mrn,
                Csn = p.Csn,
                DateOfBirth = p.DateOfBirth,
                Gender = p.Gender != null ? p.Gender.ToString() : null,
                CreatedAt = p.CreatedAt,
                ActiveDoctorCount = p.CareAssignments
                    .Where(ca => ca.Status == CareAssignmentStatus.Active)
                    .Select(ca => ca.DoctorProfileId)
                    .Distinct()
                    .Count()
            });

            var descending = !string.Equals(
                request.SortDirection, "asc", StringComparison.OrdinalIgnoreCase);

            projected = request.SortBy?.Trim().ToLower() switch
            {
                "mrn" => descending
                    ? projected.OrderByDescending(x => x.Mrn)
                    : projected.OrderBy(x => x.Mrn),
                "dateofbirth" => descending
                    ? projected.OrderByDescending(x => x.DateOfBirth)
                    : projected.OrderBy(x => x.DateOfBirth),
                "activedoctorcount" => descending
                    ? projected.OrderByDescending(x => x.ActiveDoctorCount)
                    : projected.OrderBy(x => x.ActiveDoctorCount),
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

            await DashboardHospitalRefLoader.AttachPatientHospitalsAsync(_context, items, cancellationToken);

            return Result<PagedResult<AdminDashboardPatientDto>>.Success(new PagedResult<AdminDashboardPatientDto>
            {
                Items = items,
                TotalCount = total,
                PageIndex = request.PageIndex,
                PageSize = request.PageSize
            });
        }
    }
}
