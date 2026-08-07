using MediatR;
using Microsoft.EntityFrameworkCore;
using MQHealth.Server.Application.Common;
using MQHealth.Server.Application.DTOs;
using MQHealth.Server.Domain.Entities;
using MQHealth.Server.Domain.Enums;
using MQHealth.Server.Infrastructure.Persistance;

namespace MQHealth.Server.Features.Admin.CareAssignment.Queries;

public class GetHospitalAssignablePatientsQuery : IRequest<Result<List<AssignablePersonDto>>>
{
    public Guid HospitalId { get; set; }

    public string? Search { get; set; }
}


public class GetHospitalAssignablePatientsQueryHandler(AppDbContext context)
    : IRequestHandler<GetHospitalAssignablePatientsQuery, Result<List<AssignablePersonDto>>>
{
    private readonly AppDbContext _context = context;


    public async Task<Result<List<AssignablePersonDto>>> Handle(
        GetHospitalAssignablePatientsQuery request,
        CancellationToken cancellationToken)
    {
        IQueryable<PatientProfile> query = _context.PatientProfiles
            .AsNoTracking()
            .Where(p =>
                p.User.Role == UserRole.Patient &&
                p.User.Status == UserStatus.Approved &&
                p.User.HospitalMemberships.Any(m =>
                    m.HospitalId == request.HospitalId) &&
                !p.Rooms.Any(r =>
                    r.HospitalId == request.HospitalId));


        if (!string.IsNullOrWhiteSpace(request.Search))
        {
            var search = request.Search.Trim();

            query = query.Where(p =>
                EF.Functions.ILike(
                    p.User.FirstName + " " + p.User.LastName,
                    $"%{search}%") ||
                EF.Functions.ILike(
                    p.User.Email!,
                    $"%{search}%") ||
                (p.Mrn != null &&
                 EF.Functions.ILike(
                     p.Mrn,
                     $"%{search}%")));
        }


        var patients = await query
            .OrderBy(p => p.User.FirstName)
            .ThenBy(p => p.User.LastName)
            .Select(p => new AssignablePersonDto
            {
                ProfileId = p.Id,
                UserId = p.UserId,
                FullName = p.User.FirstName + " " + p.User.LastName,
                Extra = p.Mrn
            })
            .ToListAsync(cancellationToken);


        return Result<List<AssignablePersonDto>>.Success(patients);
    }
}