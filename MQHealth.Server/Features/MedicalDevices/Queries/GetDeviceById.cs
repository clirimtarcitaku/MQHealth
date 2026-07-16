using AutoMapper;
using MediatR;
using Microsoft.EntityFrameworkCore;
using MQHealth.Server.Application.Common;
using MQHealth.Server.Application.DTOs;
using MQHealth.Server.Infrastructure.Persistance;

namespace MQHealth.Server.Features.MedicalDevices.Queries;

public class GetDeviceById
{
    public class Query : IRequest<Result<MedicalDeviceDetailDto>>
    {
        public Guid Id { get; set; }
        public Guid HospitalId { get; set; }
    }

    public class QueryHandler(AppDbContext dbContext, IMapper mapper)
        : IRequestHandler<Query, Result<MedicalDeviceDetailDto>>
    {
        private readonly AppDbContext _dbContext = dbContext;
        private readonly IMapper _mapper = mapper;

        public async Task<Result<MedicalDeviceDetailDto>> Handle(
            Query request,
            CancellationToken cancellationToken)
        {
            // Verify hospital exists
            var hospitalExists = await _dbContext.Hospitals
                .AnyAsync(x => x.Id == request.HospitalId && x.IsActive, cancellationToken);

            if (!hospitalExists)
            {
                return Result<MedicalDeviceDetailDto>.Failure(
                                    ApiErrorCode.NotFound,
                                    "Hospital not found or is inactive.");
            }

            // Get device
            var device = await _dbContext.MedicalDevices
                .AsNoTracking()
                .Include(x => x.PatientProfile)
                .ThenInclude(x => x.User)
                .Include(x => x.HealthMetricReadings)
                .FirstOrDefaultAsync(x => x.Id == request.Id && x.HospitalId == request.HospitalId, cancellationToken);

            if (device == null)
            {
                return Result<MedicalDeviceDetailDto>.Failure(
                                    ApiErrorCode.NotFound,
                                    "Device not found in this hospital.");

            }

            var result = _mapper.Map<MedicalDeviceDetailDto>(device);
            return Result<MedicalDeviceDetailDto>.Success(result);
        }
    }
}
