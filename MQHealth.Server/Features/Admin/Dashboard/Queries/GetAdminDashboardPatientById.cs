using MediatR;
using Microsoft.EntityFrameworkCore;
using MQHealth.Server.Application.Common;
using MQHealth.Server.Application.DTOs;
using MQHealth.Server.Domain.Enums;
using MQHealth.Server.Infrastructure.Persistance;

namespace MQHealth.Server.Features.Admin.Dashboard.Queries;

public class GetAdminDashboardPatientById
{
    public class Query : IRequest<Result<AdminDashboardPatientDto>>, IAuditable
    {
        Guid? IAuditable.AuditTargetId => PatientProfileId;

        public Guid PatientProfileId { get; set; }
    }

    public class QueryHandler(AppDbContext context)
        : IRequestHandler<Query, Result<AdminDashboardPatientDto>>
    {
        private readonly AppDbContext _context = context;

        public async Task<Result<AdminDashboardPatientDto>> Handle(
            Query request,
            CancellationToken cancellationToken)
        {
            var patient = await _context.PatientProfiles
                .AsNoTracking()
                .Where(p => p.Id == request.PatientProfileId)
                .Select(p => new AdminDashboardPatientDto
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
                })
                .FirstOrDefaultAsync(cancellationToken);

            if (patient is null)
            {
                return Result<AdminDashboardPatientDto>.Failure(
                    ApiErrorCode.NotFound, "Patient not found.");
            }

            await DashboardHospitalRefLoader.AttachPatientHospitalsAsync(
                _context, [patient], cancellationToken);

            return Result<AdminDashboardPatientDto>.Success(patient);
        }
    }
}
