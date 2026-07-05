using AutoMapper;
using AutoMapper.QueryableExtensions;
using MediatR;
using Microsoft.EntityFrameworkCore;
using MQHealth.Server.Application.Common;
using MQHealth.Server.Application.DTOs;
using MQHealth.Server.Infrastructure.Persistance;

namespace MQHealth.Server.Features.Hospitals.Queries;

public class GetHospitals
{
    public class Query : IRequest<Result<List<HospitalListDto>>>
    {
        public string? Search { get; set; }
        public string? City { get; set; }
        public string? Country { get; set; }
        public bool? IsActive { get; set; }
        public string? SortBy { get; set; }
        public string? SortDirection { get; set; }
        public int PageIndex { get; set; }
        public int PageSize { get; set; } = 20;
    }

    public class QueryHandler(AppDbContext dbContext, IMapper mapper)
        : IRequestHandler<Query, Result<List<HospitalListDto>>>
    {
        private readonly AppDbContext _dbContext = dbContext;
        private readonly IMapper _mapper = mapper;

        public async Task<Result<List<HospitalListDto>>> Handle(
            Query request,
            CancellationToken cancellationToken)
        {
            var query = _dbContext.Hospitals
                .AsNoTracking()
                .AsQueryable();

            if (!string.IsNullOrWhiteSpace(request.Search))
            {
                var search = request.Search.Trim().ToLower();

                query = query.Where(x =>
                    x.Name.ToLower().Contains(search) ||
                    x.Code.ToLower().Contains(search) ||
                    (x.City != null && x.City.ToLower().Contains(search)) ||
                    (x.Country != null && x.Country.ToLower().Contains(search)) ||
                    (x.Email != null && x.Email.ToLower().Contains(search)) ||
                    (x.PhoneNumber != null && x.PhoneNumber.ToLower().Contains(search)));
            }

            if (!string.IsNullOrWhiteSpace(request.City))
            {
                var city = request.City.Trim().ToLower();
                query = query.Where(x => x.City != null && x.City.ToLower().Contains(city));
            }

            if (!string.IsNullOrWhiteSpace(request.Country))
            {
                var country = request.Country.Trim().ToLower();
                query = query.Where(x => x.Country != null && x.Country.ToLower().Contains(country));
            }

            if (request.IsActive.HasValue)
                query = query.Where(x => x.IsActive == request.IsActive.Value);

            var descending = string.Equals(
                request.SortDirection,
                "desc",
                StringComparison.OrdinalIgnoreCase);

            query = request.SortBy?.ToLower() switch
            {
                "code" => descending ? query.OrderByDescending(x => x.Code) : query.OrderBy(x => x.Code),
                "city" => descending ? query.OrderByDescending(x => x.City) : query.OrderBy(x => x.City),
                "country" => descending ? query.OrderByDescending(x => x.Country) : query.OrderBy(x => x.Country),
                "createdat" => descending ? query.OrderByDescending(x => x.CreatedAt) : query.OrderBy(x => x.CreatedAt),
                "isactive" => descending ? query.OrderByDescending(x => x.IsActive) : query.OrderBy(x => x.IsActive),
                _ => descending ? query.OrderByDescending(x => x.Name) : query.OrderBy(x => x.Name)
            };

            var pageIndex = request.PageIndex < 0 ? 0 : request.PageIndex;
            var pageSize = request.PageSize <= 0 ? 20 : Math.Min(request.PageSize, 100);

            var hospitals = await query
                .Skip(pageIndex * pageSize)
                .Take(pageSize)
                .ProjectTo<HospitalListDto>(_mapper.ConfigurationProvider)
                .ToListAsync(cancellationToken);

            return Result<List<HospitalListDto>>.Success(hospitals);
        }
    }
}