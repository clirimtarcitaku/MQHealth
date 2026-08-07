using MediatR;
using Microsoft.EntityFrameworkCore;
using MQHealth.Server.Application.Common;
using MQHealth.Server.Application.DTOs;
using MQHealth.Server.Domain.Enums;
using MQHealth.Server.Infrastructure.Persistance;

namespace MQHealth.Server.Features.Doctor.Queries;

/// <summary>
/// Returns patients assigned to the requesting doctor.
/// Used to populate the patient filter dropdown on the doctor dashboard.
/// </summary>
public class GetDoctorPatients
{
    public class Query : IRequest<Result<List<DoctorPatientDto>>>
    {
        public Guid CurrentUserId { get; set; }

        /// <summary>
        /// If true, only return Active assignments; if false return all (including Ended).
        /// </summary>
        public bool ActiveOnly { get; set; } = true;

        /// <summary>
        /// Optional: filter by hospital
        /// </summary>
        public Guid? HospitalId { get; set; }
    }

    public class QueryHandler(AppDbContext context)
        : IRequestHandler<Query, Result<List<DoctorPatientDto>>>
    {
        private readonly AppDbContext _context = context;

        public async Task<Result<List<DoctorPatientDto>>> Handle(
            Query request,
            CancellationToken cancellationToken)
        {
            var doctorProfile = await _context.DoctorProfiles
                .AsNoTracking()
                .Where(x => x.UserId == request.CurrentUserId)
                .FirstOrDefaultAsync(cancellationToken);

            if (doctorProfile == null)
            {
                return Result<List<DoctorPatientDto>>.Failure(
                    ApiErrorCode.NotFound,
                    "Doctor profile not found.");
            }

            var query = _context.CareAssignments
                .AsNoTracking()
                .Where(x => x.DoctorProfileId == doctorProfile.Id);

            if (request.ActiveOnly)
                query = query.Where(x => x.Status == CareAssignmentStatus.Active);

            if (request.HospitalId.HasValue)
                query = query.Where(x => x.HospitalId == request.HospitalId.Value);

            var assignments = await query
                .Include(x => x.PatientProfile).ThenInclude(p => p.User)
                .Include(x => x.Hospital)
                .Select(x => new DoctorPatientDto
                {
                    PatientProfileId = x.PatientProfileId,
                    UserId = x.PatientProfile.UserId,
                    FullName = (x.PatientProfile.User.FirstName + " " + x.PatientProfile.User.LastName).Trim(),
                    Mrn = x.PatientProfile.Mrn,
                    HospitalId = x.HospitalId,
                    HospitalName = x.Hospital.Name,
                    AssignmentStatus = x.Status.ToString(),
                    AssignedAt = x.AssignedAt
                })
                .ToListAsync(cancellationToken);

            var patients = assignments
                .GroupBy(x => (x.PatientProfileId, x.HospitalId))
                .Select(g => g.OrderByDescending(x => x.AssignedAt).First())
                .OrderBy(x => x.FullName)
                .ToList();

            return Result<List<DoctorPatientDto>>.Success(patients);
        }
    }
}
