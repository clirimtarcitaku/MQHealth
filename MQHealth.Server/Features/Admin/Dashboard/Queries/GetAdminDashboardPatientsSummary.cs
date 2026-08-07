using MediatR;
using Microsoft.EntityFrameworkCore;
using MQHealth.Server.Application.Common;
using MQHealth.Server.Application.DTOs;
using MQHealth.Server.Domain.Enums;
using MQHealth.Server.Infrastructure.Persistance;

namespace MQHealth.Server.Features.Admin.Dashboard.Queries;

public class GetAdminDashboardPatientsSummary
{
    public class Query : IRequest<Result<AdminDashboardPatientsSummaryDto>>
    {
    }

    public class QueryHandler(AppDbContext context)
        : IRequestHandler<Query, Result<AdminDashboardPatientsSummaryDto>>
    {
        private readonly AppDbContext _context = context;

        public async Task<Result<AdminDashboardPatientsSummaryDto>> Handle(
            Query request,
            CancellationToken cancellationToken)
        {
            var totalPatients = await _context.PatientProfiles.CountAsync(cancellationToken);

            var patientsWithActiveDoctor = await _context.PatientProfiles
                .CountAsync(p => p.CareAssignments.Any(ca => ca.Status == CareAssignmentStatus.Active), cancellationToken);

            var totalActiveAssignments = await _context.CareAssignments
                .CountAsync(ca => ca.Status == CareAssignmentStatus.Active, cancellationToken);

            return Result<AdminDashboardPatientsSummaryDto>.Success(new AdminDashboardPatientsSummaryDto
            {
                TotalPatients = totalPatients,
                PatientsWithActiveDoctor = patientsWithActiveDoctor,
                TotalActiveAssignments = totalActiveAssignments
            });
        }
    }
}
