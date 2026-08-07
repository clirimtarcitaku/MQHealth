using MediatR;
using Microsoft.EntityFrameworkCore;
using MQHealth.Server.Application.Common;
using MQHealth.Server.Application.DTOs;
using MQHealth.Server.Domain.Enums;
using MQHealth.Server.Infrastructure.Persistance;

namespace MQHealth.Server.Features.Admin.CareAssignment.Queries;

public class GetHospitalAssignableDoctorsQuery : IRequest<Result<List<AssignablePersonDto>>>
{
    public Guid HospitalId { get; set; }

    public string? Search { get; set; }
}

public class GetHospitalAssignableDoctorsQueryHandler(AppDbContext context)
    : IRequestHandler<GetHospitalAssignableDoctorsQuery, Result<List<AssignablePersonDto>>>
{
    private readonly AppDbContext _context = context;

    public async Task<Result<List<AssignablePersonDto>>> Handle(
        GetHospitalAssignableDoctorsQuery request,
        CancellationToken cancellationToken)
    {
        var query = _context.DoctorProfiles
            .AsNoTracking()
            .Where(d =>
                d.User.Role == UserRole.Doctor &&
                d.User.Status == UserStatus.Approved &&
                d.User.HospitalMemberships.Any(m =>
                    m.HospitalId == request.HospitalId));


        if (!string.IsNullOrWhiteSpace(request.Search))
        {
            var search = request.Search.Trim();

            query = query.Where(d =>
                EF.Functions.ILike(
                    d.User.FirstName + " " + d.User.LastName,
                    $"%{search}%") ||
                EF.Functions.ILike(
                    d.User.Email!,
                    $"%{search}%"));
        }


        var doctors = await query
            .OrderBy(d => d.User.FirstName)
            .ThenBy(d => d.User.LastName)
            .Select(d => new AssignablePersonDto
            {
                ProfileId = d.Id,
                UserId = d.UserId,
                FullName = d.User.FirstName + " " + d.User.LastName,
                Extra = d.Specialty
            })
            .ToListAsync(cancellationToken);

        return Result<List<AssignablePersonDto>>.Success(doctors);
    }
}