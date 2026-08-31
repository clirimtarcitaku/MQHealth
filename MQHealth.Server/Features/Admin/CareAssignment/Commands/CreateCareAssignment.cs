using FluentValidation;
using MediatR;
using Microsoft.EntityFrameworkCore;
using MQHealth.Server.Application.Common;
using MQHealth.Server.Application.DTOs;
using MQHealth.Server.Domain.Entities;
using MQHealth.Server.Domain.Enums;
using MQHealth.Server.Infrastructure.Persistance;

namespace MQHealth.Server.Features.Admin.CareAssignment.Commands;

public class CreateCareAssignment
{
    public class Command : IRequest<Result<CareAssignmentDto>>
    {
        public Guid DoctorProfileId { get; set; }
        public Guid PatientProfileId { get; set; }
        public Guid HospitalId { get; set; }
        public string? Notes { get; set; }
        public Guid AssignedByUserId { get; set; }
    }

    public class CommandValidator : AbstractValidator<Command>
    {
        public CommandValidator()
        {
            RuleFor(x => x.DoctorProfileId).NotEmpty();
            RuleFor(x => x.PatientProfileId).NotEmpty();
            RuleFor(x => x.HospitalId).NotEmpty();
            RuleFor(x => x.Notes).MaximumLength(1000).When(x => x.Notes != null);
        }
    }

    public class CommandHandler(AppDbContext context)
        : IRequestHandler<Command, Result<CareAssignmentDto>>
    {
        private readonly AppDbContext _context = context;

        public async Task<Result<CareAssignmentDto>> Handle(
            Command request,
            CancellationToken cancellationToken)
        {
            // Check for an existing active assignment for this doctor+patient+hospital
            var existing = await _context.CareAssignments
                .AsNoTracking()
                .AnyAsync(x =>
                    x.DoctorProfileId == request.DoctorProfileId &&
                    x.PatientProfileId == request.PatientProfileId &&
                    x.HospitalId == request.HospitalId &&
                    x.Status == CareAssignmentStatus.Active,
                    cancellationToken);

            if (existing)
            {
                return Result<CareAssignmentDto>.Failure(
                    ApiErrorCode.BadRequest,
                    "This patient is already actively assigned to this doctor at the selected hospital.");
            }

            var assignment = new Domain.Entities.CareAssignment
            {
                Id = Guid.NewGuid(),
                DoctorProfileId = request.DoctorProfileId,
                PatientProfileId = request.PatientProfileId,
                HospitalId = request.HospitalId,
                Status = CareAssignmentStatus.Active,
                AssignedAt = DateTime.UtcNow,
                AssignedByUserId = request.AssignedByUserId,
                Notes = request.Notes
            };

            _context.CareAssignments.Add(assignment);
            await _context.SaveChangesAsync(cancellationToken);

            // Reload with navigation properties for the response
            var created = await _context.CareAssignments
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

            return Result<CareAssignmentDto>.Success(created!);
        }
    }
}
