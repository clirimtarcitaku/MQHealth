using MediatR;
using Microsoft.EntityFrameworkCore;
using MQHealth.Server.Application.Common;
using MQHealth.Server.Application.DTOs;
using MQHealth.Server.Domain.Enums;
using MQHealth.Server.Infrastructure.Persistance;

namespace MQHealth.Server.Features.Admin.Dashboard.Queries;

public class GetAdminDashboardDoctorById
{
    public class Query : IRequest<Result<AdminDashboardDoctorDto>>
    {
        public Guid DoctorProfileId { get; set; }
    }

    public class QueryHandler(AppDbContext context)
        : IRequestHandler<Query, Result<AdminDashboardDoctorDto>>
    {
        private readonly AppDbContext _context = context;

        public async Task<Result<AdminDashboardDoctorDto>> Handle(
            Query request,
            CancellationToken cancellationToken)
        {
            var doctor = await _context.DoctorProfiles
                .AsNoTracking()
                .Where(d => d.Id == request.DoctorProfileId)
                .Select(d => new AdminDashboardDoctorDto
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
                })
                .FirstOrDefaultAsync(cancellationToken);

            if (doctor is null)
            {
                return Result<AdminDashboardDoctorDto>.Failure(
                    ApiErrorCode.NotFound, "Doctor not found.");
            }

            await DashboardHospitalRefLoader.AttachDoctorHospitalsAsync(
                _context, [doctor], cancellationToken);

            return Result<AdminDashboardDoctorDto>.Success(doctor);
        }
    }
}
