using AutoMapper;
using AutoMapper.QueryableExtensions;
using MediatR;
using Microsoft.EntityFrameworkCore;
using MQHealth.Server.Application.Common;
using MQHealth.Server.Application.DTOs;
using MQHealth.Server.Infrastructure.Persistance;

namespace MQHealth.Server.Features.MedicalDevices.Queries;

public class GetDevicesByPatientId
{
    public class Query : IRequest<Result<PaginatedMedicalDevicesDto>>
    {
        public Guid HospitalId { get; set; }
        public Guid PatientId { get; set; }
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

            // Verify patient exists
            var patientExists = await _dbContext.PatientProfiles
                .AnyAsync(x => x.Id == request.PatientId, cancellationToken);

            if (!patientExists)
            {
                return Result<PaginatedMedicalDevicesDto>.Failure(
                                    ApiErrorCode.NotFound,
                                    "Patient not found or is inactive.");
            }

            var query = _dbContext.MedicalDevices
                .AsNoTracking()
                .Where(x => x.HospitalId == request.HospitalId && x.PatientProfileId == request.PatientId);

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
