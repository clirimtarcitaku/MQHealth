using AutoMapper;
using AutoMapper.QueryableExtensions;
using MediatR;
using Microsoft.EntityFrameworkCore;
using MQHealth.Server.Application.Common;
using MQHealth.Server.Application.DTOs;
using MQHealth.Server.Infrastructure.Persistance;

namespace MQHealth.Server.Features.Hospitals.Queries;

public class GetHospitalById
{
    public class Query : IRequest<Result<HospitalDetailDto>>
    {
        public Guid Id { get; set; }
    }

    public class QueryHandler(AppDbContext dbContext, IMapper mapper)
        : IRequestHandler<Query, Result<HospitalDetailDto>>
    {
        private readonly AppDbContext _dbContext = dbContext;
        private readonly IMapper _mapper = mapper;

        public async Task<Result<HospitalDetailDto>> Handle(
            Query request,
            CancellationToken cancellationToken)
        {
            var hospital = await _dbContext.Hospitals
                .AsNoTracking()
                .Where(x => x.Id == request.Id)
                .ProjectTo<HospitalDetailDto>(_mapper.ConfigurationProvider)
                .FirstOrDefaultAsync(cancellationToken);

            if (hospital is null)
            {
                return Result<HospitalDetailDto>.Failure(
                    ApiErrorCode.NotFound,
                    "Hospital not found.");
            }

            return Result<HospitalDetailDto>.Success(hospital);
        }
    }
}