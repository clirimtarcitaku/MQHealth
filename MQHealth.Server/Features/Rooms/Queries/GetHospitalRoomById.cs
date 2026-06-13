using AutoMapper;
using AutoMapper.QueryableExtensions;
using MediatR;
using Microsoft.EntityFrameworkCore;
using MQHealth.Server.Application.Common;
using MQHealth.Server.Application.DTOs;
using MQHealth.Server.Infrastructure.Persistance;

namespace MQHealth.Server.Features.Rooms.Queries;

public class GetHospitalRoomById
{
    public class Query : IRequest<Result<RoomDto>>
    {
        public Guid HospitalId { get; set; }
        public Guid RoomId { get; set; }
    }

    public class QueryHandler(AppDbContext dbContext, IMapper mapper)
        : IRequestHandler<Query, Result<RoomDto>>
    {
        private readonly AppDbContext _dbContext = dbContext;
        private readonly IMapper _mapper = mapper;

        public async Task<Result<RoomDto>> Handle(
            Query request,
            CancellationToken cancellationToken)
        {
            var room = await _dbContext.Rooms
                .AsNoTracking()
                .Where(x => x.Id == request.RoomId && x.HospitalId == request.HospitalId)
                .ProjectTo<RoomDto>(_mapper.ConfigurationProvider)
                .FirstOrDefaultAsync(cancellationToken);

            if (room is null)
                return Result<RoomDto>.Failure(ApiErrorCode.NotFound, "Room not found.");

            return Result<RoomDto>.Success(room);
        }
    }
}