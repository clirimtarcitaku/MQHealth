using MediatR;
using Microsoft.EntityFrameworkCore;
using MQHealth.Server.Application.DTOs;
using MQHealth.Server.Infrastructure.Persistance;

namespace MQHealth.Server.Features.Hospitals.Queries;

public class GetHospitalsLookup
{
    public class Query : IRequest<HospitalLookupResponseDto>
    {
        public string? Search { get; set; }
        public int PageIndex { get; set; } = 0;
        public int PageSize { get; set; } = 20;
    }

    public class QueryHandler(AppDbContext context) : IRequestHandler<Query, HospitalLookupResponseDto>
    {
        private const int MaxAvailableNames = 50;

        private readonly AppDbContext _context = context;

        public async Task<HospitalLookupResponseDto> Handle(Query request, CancellationToken cancellationToken)
        {
            var pageIndex = Math.Max(request.PageIndex, 0);
            var pageSize = Math.Clamp(request.PageSize, 1, 100);

            var hospitals = _context.Hospitals
                .AsNoTracking()
                .Where(x => x.IsActive);

            if (!string.IsNullOrWhiteSpace(request.Search))
            {
                var searchTerm = $"%{request.Search.Trim()}%";
                hospitals = hospitals.Where(x =>
                    EF.Functions.ILike(x.Name, searchTerm) ||
                    EF.Functions.ILike(x.Code, searchTerm));
            }

            var totalCount = await hospitals.CountAsync(cancellationToken);

            var hospitalList = await hospitals
                .OrderBy(x => x.Name)
                .ThenBy(x => x.Id)
                .Skip(pageIndex * pageSize)
                .Take(pageSize)
                .Select(x => new HospitalLookupDto
                {
                    Id = x.Id,
                    Name = x.Name,
                    Code = x.Code
                })
                .ToListAsync(cancellationToken);

            // Suggestions for the search box: distinct names of the filtered set, capped.
            var availableNames = await hospitals
                .Select(x => x.Name)
                .Distinct()
                .OrderBy(x => x)
                .Take(MaxAvailableNames)
                .ToListAsync(cancellationToken);

            return new HospitalLookupResponseDto
            {
                Hospitals = hospitalList,
                AvailableNames = availableNames,
                TotalCount = totalCount
            };
        }
    }
}
