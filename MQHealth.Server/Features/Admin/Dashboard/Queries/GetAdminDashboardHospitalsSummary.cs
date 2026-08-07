using MediatR;
using Microsoft.EntityFrameworkCore;
using MQHealth.Server.Application.Common;
using MQHealth.Server.Application.DTOs;
using MQHealth.Server.Domain.Enums;
using MQHealth.Server.Infrastructure.Persistance;

namespace MQHealth.Server.Features.Admin.Dashboard.Queries;

public class GetAdminDashboardHospitalsSummary
{
    public class Query : IRequest<Result<AdminDashboardHospitalsSummaryDto>>
    {
    }

    public class QueryHandler(AppDbContext context)
        : IRequestHandler<Query, Result<AdminDashboardHospitalsSummaryDto>>
    {
        private readonly AppDbContext _context = context;

        public async Task<Result<AdminDashboardHospitalsSummaryDto>> Handle(
            Query request,
            CancellationToken cancellationToken)
        {
            var totalHospitals = await _context.Hospitals.CountAsync(cancellationToken);

            var activeHospitals = await _context.Hospitals
                .CountAsync(h => h.IsActive, cancellationToken);

            var totalRooms = await _context.Rooms.CountAsync(cancellationToken);

            var totalActiveCareAssignments = await _context.CareAssignments
                .CountAsync(ca => ca.Status == CareAssignmentStatus.Active, cancellationToken);

            return Result<AdminDashboardHospitalsSummaryDto>.Success(new AdminDashboardHospitalsSummaryDto
            {
                TotalHospitals = totalHospitals,
                ActiveHospitals = activeHospitals,
                TotalRooms = totalRooms,
                TotalActiveCareAssignments = totalActiveCareAssignments
            });
        }
    }
}
