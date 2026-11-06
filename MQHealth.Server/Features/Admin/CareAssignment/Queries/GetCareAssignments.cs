using MediatR;
using Microsoft.EntityFrameworkCore;
using MQHealth.Server.Application.Common;
using MQHealth.Server.Application.DTOs;
using MQHealth.Server.Domain.Enums;
using MQHealth.Server.Infrastructure.Persistance;

namespace MQHealth.Server.Features.Admin.CareAssignment.Queries;

public class GetCareAssignments
{
    public class Query : IRequest<Result<PagedResult<CareAssignmentDto>>>
    {
        public Guid? DoctorProfileId { get; set; }
        public Guid? PatientProfileId { get; set; }
        public Guid? HospitalId { get; set; }
        public CareAssignmentStatus? Status { get; set; }
        public string? Search { get; set; }
        public string? SortBy { get; set; }
        public string? SortDirection { get; set; }
        public int PageIndex { get; set; } = 0;
        public int PageSize { get; set; } = 20;
    }

    public class QueryHandler(AppDbContext context)
        : IRequestHandler<Query, Result<PagedResult<CareAssignmentDto>>>
    {
        private readonly AppDbContext _context = context;

        public async Task<Result<PagedResult<CareAssignmentDto>>> Handle(
            Query request,
            CancellationToken cancellationToken)
        {
            request.PageIndex = Math.Max(request.PageIndex, 0);
            request.PageSize = Math.Clamp(request.PageSize, 1, 100);

            var query = _context.CareAssignments
                .AsNoTracking()
                .Include(x => x.DoctorProfile).ThenInclude(d => d.User)
                .Include(x => x.PatientProfile).ThenInclude(p => p.User)
                .Include(x => x.Hospital)
                .Include(x => x.AssignedByUser)
                .AsQueryable();

            if (request.DoctorProfileId.HasValue)
                query = query.Where(x => x.DoctorProfileId == request.DoctorProfileId.Value);

            if (request.PatientProfileId.HasValue)
                query = query.Where(x => x.PatientProfileId == request.PatientProfileId.Value);

            if (request.HospitalId.HasValue)
                query = query.Where(x => x.HospitalId == request.HospitalId.Value);

            if (request.Status.HasValue)
                query = query.Where(x => x.Status == request.Status.Value);

            if (!string.IsNullOrWhiteSpace(request.Search))
            {
                var search = request.Search.Trim().ToLower();
                query = query.Where(x =>
                    (x.DoctorProfile.User.FirstName + " " + x.DoctorProfile.User.LastName).ToLower().Contains(search) ||
                    (x.PatientProfile.User.FirstName + " " + x.PatientProfile.User.LastName).ToLower().Contains(search) ||
                    x.Hospital.Name.ToLower().Contains(search));
            }

            var total = await query.CountAsync(cancellationToken);

            var descending = !string.Equals(
                request.SortDirection, "asc", StringComparison.OrdinalIgnoreCase);

            query = request.SortBy?.Trim().ToLower() switch
            {
                "doctor" => descending
                    ? query.OrderByDescending(x => x.DoctorProfile.User.FirstName).ThenByDescending(x => x.DoctorProfile.User.LastName)
                    : query.OrderBy(x => x.DoctorProfile.User.FirstName).ThenBy(x => x.DoctorProfile.User.LastName),
                "patient" => descending
                    ? query.OrderByDescending(x => x.PatientProfile.User.FirstName).ThenByDescending(x => x.PatientProfile.User.LastName)
                    : query.OrderBy(x => x.PatientProfile.User.FirstName).ThenBy(x => x.PatientProfile.User.LastName),
                "hospital" => descending
                    ? query.OrderByDescending(x => x.Hospital.Name)
                    : query.OrderBy(x => x.Hospital.Name),
                "status" => descending
                    ? query.OrderByDescending(x => x.Status)
                    : query.OrderBy(x => x.Status),
                "endedat" => descending
                    ? query.OrderByDescending(x => x.EndedAt)
                    : query.OrderBy(x => x.EndedAt),
                _ => descending
                    ? query.OrderByDescending(x => x.AssignedAt)
                    : query.OrderBy(x => x.AssignedAt),
            };

            var items = await query
                .Skip(request.PageIndex * request.PageSize)
                .Take(request.PageSize)
                .Select(x => new CareAssignmentDto
                {
                    Id = x.Id,
                    DoctorProfileId = x.DoctorProfileId,
                    DoctorFullName = x.DoctorProfile.User.FirstName + " " + x.DoctorProfile.User.LastName,
                    DoctorSpecialty = x.DoctorProfile.Specialty,
                    PatientProfileId = x.PatientProfileId,
                    PatientFullName = x.PatientProfile.User.FirstName + " " + x.PatientProfile.User.LastName,
                    PatientMrn = x.PatientProfile.Mrn,
                    HospitalId = x.HospitalId,
                    HospitalName = x.Hospital.Name,
                    Status = x.Status.ToString(),
                    AssignedAt = x.AssignedAt,
                    EndedAt = x.EndedAt,
                    Notes = x.Notes,
                    AssignedByUserId = x.AssignedByUserId,
                    AssignedByFullName = x.AssignedByUser != null
                        ? x.AssignedByUser.FirstName + " " + x.AssignedByUser.LastName
                        : null
                })
                .ToListAsync(cancellationToken);

            return Result<PagedResult<CareAssignmentDto>>.Success(new PagedResult<CareAssignmentDto>
            {
                Items = items,
                TotalCount = total,
                PageIndex = request.PageIndex,
                PageSize = request.PageSize
            });
        }
    }
}
