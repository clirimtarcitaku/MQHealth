using AutoMapper;
using AutoMapper.QueryableExtensions;
using MediatR;
using Microsoft.EntityFrameworkCore;
using MQHealth.Server.Application.Common;
using MQHealth.Server.Application.DTOs;
using MQHealth.Server.Infrastructure.Persistance;

namespace MQHealth.Server.Features.Rooms.Queries;

public class GetHospitalRooms
{
    public class Query : IRequest<Result<List<RoomDto>>>
    {
        public Guid HospitalId { get; set; }
        public string? Search { get; set; }
        public string? Department { get; set; }
        public bool? IsActive { get; set; }
        public bool? IsOccupied { get; set; }
        public string? SortBy { get; set; }
        public string? SortDirection { get; set; }
        public int PageIndex { get; set; }
        public int PageSize { get; set; } = 20;
    }

    public class QueryHandler(AppDbContext dbContext, IMapper mapper)
        : IRequestHandler<Query, Result<List<RoomDto>>>
    {
        private readonly AppDbContext _dbContext = dbContext;
        private readonly IMapper _mapper = mapper;

        public async Task<Result<List<RoomDto>>> Handle(
            Query request,
            CancellationToken cancellationToken)
        {
            var hospitalExists = await _dbContext.Hospitals
                .AnyAsync(x => x.Id == request.HospitalId, cancellationToken);

            if (!hospitalExists)
                return Result<List<RoomDto>>.Failure(ApiErrorCode.NotFound, "Hospital not found.");

            var query = _dbContext.Rooms
                .AsNoTracking()
                .Where(x => x.HospitalId == request.HospitalId);

            if (!string.IsNullOrWhiteSpace(request.Search))
            {
                var search = request.Search.Trim().ToLower();

                query = query.Where(x =>
                    x.RoomNumber.ToLower().Contains(search) ||
                    (x.Department != null && x.Department.ToLower().Contains(search)) ||
                    (x.RoomType != null && x.RoomType.ToLower().Contains(search)));
            }

            if (!string.IsNullOrWhiteSpace(request.Department))
            {
                var department = request.Department.Trim().ToLower();
                query = query.Where(x => x.Department != null && x.Department.ToLower().Contains(department));
            }

            if (request.IsActive.HasValue)
                query = query.Where(x => x.IsActive == request.IsActive.Value);

            if (request.IsOccupied.HasValue)
            {
                query = request.IsOccupied.Value
                    ? query.Where(x => x.PatientProfileId != null)
                    : query.Where(x => x.PatientProfileId == null);
            }

            var descending = string.Equals(
                request.SortDirection,
                "desc",
                StringComparison.OrdinalIgnoreCase);

            query = request.SortBy?.ToLower() switch
            {
                "floor" => descending ? query.OrderByDescending(x => x.FloorNumber) : query.OrderBy(x => x.FloorNumber),
                "department" => descending ? query.OrderByDescending(x => x.Department) : query.OrderBy(x => x.Department),
                "type" => descending ? query.OrderByDescending(x => x.RoomType) : query.OrderBy(x => x.RoomType),
                "capacity" => descending ? query.OrderByDescending(x => x.Capacity) : query.OrderBy(x => x.Capacity),
                "createdat" => descending ? query.OrderByDescending(x => x.CreatedAt) : query.OrderBy(x => x.CreatedAt),
                _ => descending ? query.OrderByDescending(x => x.RoomNumber) : query.OrderBy(x => x.RoomNumber)
            };

            var pageIndex = request.PageIndex < 0 ? 0 : request.PageIndex;
            var pageSize = request.PageSize <= 0 ? 20 : Math.Min(request.PageSize, 100);

            var rooms = await query
                .Skip(pageIndex * pageSize)
                .Take(pageSize)
                .ProjectTo<RoomDto>(_mapper.ConfigurationProvider)
                .ToListAsync(cancellationToken);

            return Result<List<RoomDto>>.Success(rooms);
        }
    }
}