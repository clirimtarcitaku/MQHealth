using AutoMapper;
using AutoMapper.QueryableExtensions;
using MediatR;
using Microsoft.EntityFrameworkCore;
using MQHealth.Server.Application.Common;
using MQHealth.Server.Application.DTOs;
using MQHealth.Server.Domain.Enums;
using MQHealth.Server.Infrastructure.Persistance;

namespace MQHealth.Server.Features.MedicalDevices.Queries;

public class GetDevices
{
    public class Query : IRequest<Result<PaginatedMedicalDevicesDto>>
    {
        public Guid HospitalId { get; set; }
        public string? Search { get; set; }
        public DeviceType[]? DeviceTypes { get; set; }
        public bool? IsActive { get; set; }
        public Guid? PatientProfileId { get; set; }
        public bool? UnassignedOnly { get; set; }
        public string? SortBy { get; set; }
        public string? SortDirection { get; set; }
        public int PageIndex { get; set; }
        public int PageSize { get; set; } = 20;
    }

    public class QueryHandler(AppDbContext dbContext, IMapper mapper)
        : IRequestHandler<Query, Result<PaginatedMedicalDevicesDto>>
    {
        private readonly AppDbContext _dbContext = dbContext;
        private readonly IMapper _mapper = mapper;

        public async Task<Result<PaginatedMedicalDevicesDto>> Handle(
            Query request,
            CancellationToken cancellationToken)
        {
            // Verify hospital exists
            var hospitalExists = await _dbContext.Hospitals
                .AnyAsync(x => x.Id == request.HospitalId && x.IsActive, cancellationToken);

            if (!hospitalExists)
            {
                return Result<PaginatedMedicalDevicesDto>.Failure(
                    ApiErrorCode.NotFound,
                    "Hospital not found or is inactive.");
            }

            var query = _dbContext.MedicalDevices
                .AsNoTracking()
                .Where(x => x.HospitalId == request.HospitalId);

            // Apply filters
            if (!string.IsNullOrWhiteSpace(request.Search))
            {
                var search = request.Search.Trim().ToLower();
                query = query.Where(x =>
                    x.DeviceIdentifier.ToLower().Contains(search) ||
                    (x.Name != null && x.Name.ToLower().Contains(search)));
            }

            if (request.DeviceTypes != null && request.DeviceTypes.Length > 0)
            {
                query = query.Where(x => request.DeviceTypes.Contains(x.DeviceType));
            }

            if (request.IsActive.HasValue)
            {
                query = query.Where(x => x.IsActive == request.IsActive.Value);
            }

            if (request.PatientProfileId.HasValue && request.PatientProfileId != Guid.Empty)
            {
                query = query.Where(x => x.PatientProfileId == request.PatientProfileId);
            }

            if (request.UnassignedOnly == true)
            {
                query = query.Where(x => x.PatientProfileId == null);
            }

            // Get total count before sorting and paging
            var totalCount = await query.CountAsync(cancellationToken);

            // Apply sorting
            var descending = string.Equals(
                request.SortDirection,
                "desc",
                StringComparison.OrdinalIgnoreCase);

            query = request.SortBy?.ToLower() switch
            {
                "name" => descending ? query.OrderByDescending(x => x.Name ?? string.Empty) : query.OrderBy(x => x.Name ?? string.Empty),
                "type" => descending ? query.OrderByDescending(x => x.DeviceType) : query.OrderBy(x => x.DeviceType),
                "patient" => descending ? query.OrderByDescending(x => x.PatientProfileId) : query.OrderBy(x => x.PatientProfileId),
                "status" => descending ? query.OrderByDescending(x => x.IsActive) : query.OrderBy(x => x.IsActive),
                "updatedat" => descending ? query.OrderByDescending(x => x.UpdatedAt) : query.OrderBy(x => x.UpdatedAt),
                "createdat" => descending ? query.OrderByDescending(x => x.CreatedAt) : query.OrderBy(x => x.CreatedAt),
                _ => descending ? query.OrderByDescending(x => x.CreatedAt) : query.OrderBy(x => x.CreatedAt)
            };

            // Apply pagination
            var pageIndex = request.PageIndex < 0 ? 0 : request.PageIndex;
            var pageSize = request.PageSize <= 0 ? 20 : Math.Min(request.PageSize, 100);

            var devices = await query
                .Skip(pageIndex * pageSize)
                .Take(pageSize)
                .ProjectTo<MedicalDeviceDto>(_mapper.ConfigurationProvider)
                .ToListAsync(cancellationToken);

            var hasNextPage = (pageIndex + 1) * pageSize < totalCount;
            var hasPreviousPage = pageIndex > 0;

            var result = new PaginatedMedicalDevicesDto
            {
                Items = devices,
                TotalCount = totalCount,
                PageIndex = pageIndex,
                PageSize = pageSize,
                HasNextPage = hasNextPage,
                HasPreviousPage = hasPreviousPage
            };

            return Result<PaginatedMedicalDevicesDto>.Success(result);
        }
    }
}
