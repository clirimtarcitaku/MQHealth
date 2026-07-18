using MediatR;
using Microsoft.EntityFrameworkCore;
using MQHealth.Server.Application.Common;
using MQHealth.Server.Application.DTOs;
using MQHealth.Server.Domain.Enums;
using MQHealth.Server.Infrastructure.Persistance;

namespace MQHealth.Server.Features.Admin.CareAssignment;

public class GetDoctorsForAssignment
{
    public class Query : IRequest<Result<List<AssignablePersonDto>>>
    {
        public string? Search { get; set; }
    }

    public class QueryHandler(AppDbContext context)
        : IRequestHandler<Query, Result<List<AssignablePersonDto>>>
    {
        private readonly AppDbContext _context = context;

        public async Task<Result<List<AssignablePersonDto>>> Handle(
            Query request,
            CancellationToken cancellationToken)
        {
            var query = _context.DoctorProfiles
                .AsNoTracking()
                .Include(x => x.User)
                .Where(x => x.User.Role == UserRole.Doctor && x.User.Status == UserStatus.Approved)
                .AsQueryable();

            if (!string.IsNullOrWhiteSpace(request.Search))
            {
                var search = request.Search.Trim().ToLower();
                query = query.Where(x =>
                    (x.User.FirstName + " " + x.User.LastName).ToLower().Contains(search) ||
                    x.User.Email!.ToLower().Contains(search));
            }

            var doctors = await query
                .OrderBy(x => x.User.FirstName)
                .ThenBy(x => x.User.LastName)
                .Select(x => new AssignablePersonDto
                {
                    ProfileId = x.Id,
                    UserId = x.UserId,
                    FullName = x.User.FirstName + " " + x.User.LastName,
                    Extra = x.Specialty
                })
                .ToListAsync(cancellationToken);

            return Result<List<AssignablePersonDto>>.Success(doctors);
        }
    }
}

public class GetPatientsForAssignment
{
    public class Query : IRequest<Result<List<AssignablePersonDto>>>
    {
        public string? Search { get; set; }
    }

    public class QueryHandler(AppDbContext context)
        : IRequestHandler<Query, Result<List<AssignablePersonDto>>>
    {
        private readonly AppDbContext _context = context;

        public async Task<Result<List<AssignablePersonDto>>> Handle(
            Query request,
            CancellationToken cancellationToken)
        {
            var query = _context.PatientProfiles
                .AsNoTracking()
                .Include(x => x.User)
                .Where(x => x.User.Role == UserRole.Patient && x.User.Status == UserStatus.Approved)
                .AsQueryable();

            if (!string.IsNullOrWhiteSpace(request.Search))
            {
                var search = request.Search.Trim().ToLower();
                query = query.Where(x =>
                    (x.User.FirstName + " " + x.User.LastName).ToLower().Contains(search) ||
                    x.User.Email!.ToLower().Contains(search) ||
                    (x.Mrn != null && x.Mrn.ToLower().Contains(search)));
            }

            var patients = await query
                .OrderBy(x => x.User.FirstName)
                .ThenBy(x => x.User.LastName)
                .Select(x => new AssignablePersonDto
                {
                    ProfileId = x.Id,
                    UserId = x.UserId,
                    FullName = x.User.FirstName + " " + x.User.LastName,
                    Extra = x.Mrn
                })
                .ToListAsync(cancellationToken);

            return Result<List<AssignablePersonDto>>.Success(patients);
        }
    }
}
