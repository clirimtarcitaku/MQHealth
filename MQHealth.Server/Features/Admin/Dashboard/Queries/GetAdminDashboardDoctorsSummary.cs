using MediatR;
using Microsoft.EntityFrameworkCore;
using MQHealth.Server.Application.Common;
using MQHealth.Server.Application.DTOs;
using MQHealth.Server.Domain.Enums;
using MQHealth.Server.Infrastructure.Persistance;

namespace MQHealth.Server.Features.Admin.Dashboard.Queries;

public class GetAdminDashboardDoctorsSummary
{
    public class Query : IRequest<Result<AdminDashboardDoctorsSummaryDto>>
    {
    }

    public class QueryHandler(AppDbContext context)
        : IRequestHandler<Query, Result<AdminDashboardDoctorsSummaryDto>>
    {
        private readonly AppDbContext _context = context;

        public async Task<Result<AdminDashboardDoctorsSummaryDto>> Handle(
            Query request,
            CancellationToken cancellationToken)
        {
            var totalDoctors = await _context.DoctorProfiles.CountAsync(cancellationToken);

            var doctorsWithActivePatients = await _context.DoctorProfiles
                .CountAsync(d => d.CareAssignments.Any(ca => ca.Status == CareAssignmentStatus.Active), cancellationToken);

            var totalActiveAssignments = await _context.CareAssignments
                .CountAsync(ca => ca.Status == CareAssignmentStatus.Active, cancellationToken);

            return Result<AdminDashboardDoctorsSummaryDto>.Success(new AdminDashboardDoctorsSummaryDto
            {
                TotalDoctors = totalDoctors,
                DoctorsWithActivePatients = doctorsWithActivePatients,
                TotalActiveAssignments = totalActiveAssignments
            });
        }
    }
}
