using MediatR;
using Microsoft.EntityFrameworkCore;
using MQHealth.Server.Application.Common;
using MQHealth.Server.Application.DTOs;
using MQHealth.Server.Domain.Enums;
using MQHealth.Server.Infrastructure.Persistance;

namespace MQHealth.Server.Features.Doctor.Queries;

/// <summary>
/// Returns the requesting doctor's own care assignments (their full patient
/// roster, including past/ended assignments) for the top-level "patients"
/// table on the doctor dashboard.
/// </summary>
public class GetDoctorCareAssignments
{
    public class Query : IRequest<Result<List<CareAssignmentDto>>>
    {
        public Guid CurrentUserId { get; set; }

        /// <summary>
        /// If true, only return Active assignments; if false return all (including Ended).
        /// </summary>
        public bool ActiveOnly { get; set; } = true;
    }

    public class QueryHandler(AppDbContext context)
        : IRequestHandler<Query, Result<List<CareAssignmentDto>>>
    {
        private readonly AppDbContext _context = context;

        public async Task<Result<List<CareAssignmentDto>>> Handle(
            Query request,
            CancellationToken cancellationToken)
        {
            var doctorProfile = await _context.DoctorProfiles
                .AsNoTracking()
                .Where(x => x.UserId == request.CurrentUserId)
                .FirstOrDefaultAsync(cancellationToken);

            if (doctorProfile == null)
            {
                return Result<List<CareAssignmentDto>>.Failure(
                    ApiErrorCode.NotFound,
                    "Doctor profile not found.");
            }

            var query = _context.CareAssignments
                .AsNoTracking()
                .Where(x => x.DoctorProfileId == doctorProfile.Id);

            if (request.ActiveOnly)
                query = query.Where(x => x.Status == CareAssignmentStatus.Active);

            var assignments = await query
                .Include(x => x.PatientProfile).ThenInclude(p => p.User)
                .Include(x => x.Hospital)
                .Include(x => x.DoctorProfile).ThenInclude(d => d.User)
                .Include(x => x.AssignedByUser)
                .OrderByDescending(x => x.Status == CareAssignmentStatus.Active)
                .ThenByDescending(x => x.AssignedAt)
                .Select(x => new CareAssignmentDto
                {
                    Id = x.Id,
                    DoctorProfileId = x.DoctorProfileId,
                    DoctorFullName = (x.DoctorProfile.User.FirstName + " " + x.DoctorProfile.User.LastName).Trim(),
                    DoctorSpecialty = x.DoctorProfile.Specialty,
                    PatientProfileId = x.PatientProfileId,
                    PatientFullName = (x.PatientProfile.User.FirstName + " " + x.PatientProfile.User.LastName).Trim(),
                    PatientMrn = x.PatientProfile.Mrn,
                    HospitalId = x.HospitalId,
                    HospitalName = x.Hospital.Name,
                    Status = x.Status.ToString(),
                    AssignedAt = x.AssignedAt,
                    EndedAt = x.EndedAt,
                    Notes = x.Notes,
                    AssignedByUserId = x.AssignedByUserId,
                    AssignedByFullName = x.AssignedByUser != null
                        ? (x.AssignedByUser.FirstName + " " + x.AssignedByUser.LastName).Trim()
                        : null
                })
                .ToListAsync(cancellationToken);

            return Result<List<CareAssignmentDto>>.Success(assignments);
        }
    }
}
