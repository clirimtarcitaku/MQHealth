using MediatR;
using Microsoft.EntityFrameworkCore;
using MQHealth.Server.Application.Common;
using MQHealth.Server.Application.DTOs;
using MQHealth.Server.Domain.Enums;
using MQHealth.Server.Infrastructure.Persistance;

namespace MQHealth.Server.Features.Admin.CareAssignment.Commands;

public class EndCareAssignment
{
    public class Command : IRequest<Result<CareAssignmentDto>>, IAuditable
    {
        Guid? IAuditable.AuditTargetId => Id;

        public Guid Id { get; set; }
    }

    public class CommandHandler(AppDbContext context)
        : IRequestHandler<Command, Result<CareAssignmentDto>>
    {
        private readonly AppDbContext _context = context;

        public async Task<Result<CareAssignmentDto>> Handle(
            Command request,
            CancellationToken cancellationToken)
        {
            var assignment = await _context.CareAssignments
                .FirstOrDefaultAsync(x => x.Id == request.Id, cancellationToken);

            if (assignment is null)
            {
                return Result<CareAssignmentDto>.Failure(
                    ApiErrorCode.NotFound,
                    "Care assignment not found.");
            }

            if (assignment.Status != CareAssignmentStatus.Active)
            {
                return Result<CareAssignmentDto>.Failure(
                    ApiErrorCode.BadRequest,
                    "Only active assignments can be ended.");
            }

            assignment.Status = CareAssignmentStatus.Ended;
            assignment.EndedAt = DateTime.UtcNow;

            await _context.SaveChangesAsync(cancellationToken);

            var updated = await _context.CareAssignments
                .AsNoTracking()
                .Include(x => x.DoctorProfile).ThenInclude(d => d.User)
                .Include(x => x.PatientProfile).ThenInclude(p => p.User)
                .Include(x => x.Hospital)
                .Include(x => x.AssignedByUser)
                .Where(x => x.Id == assignment.Id)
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
                .FirstOrDefaultAsync(cancellationToken);

            return Result<CareAssignmentDto>.Success(updated!);
        }
    }
}
