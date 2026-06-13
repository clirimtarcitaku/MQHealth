using MediatR;
using Microsoft.EntityFrameworkCore;
using MQHealth.Server.Application.Common;
using MQHealth.Server.Infrastructure.Persistance;

namespace MQHealth.Server.Features.Hospitals.Commands;

public class DeleteHospital
{
    public class Command : IRequest<Result<bool>>
    {
        public Guid Id { get; set; }
    }

    public class CommandHandler(AppDbContext dbContext)
        : IRequestHandler<Command, Result<bool>>
    {
        private readonly AppDbContext _dbContext = dbContext;

        public async Task<Result<bool>> Handle(
            Command request,
            CancellationToken cancellationToken)
        {
            var hospital = await _dbContext.Hospitals
                .FirstOrDefaultAsync(x => x.Id == request.Id, cancellationToken);

            if (hospital is null)
            {
                return Result<bool>.Failure(
                    ApiErrorCode.NotFound,
                    "Hospital not found.");
            }

            var hasRelations =
                await _dbContext.UserHospitalMemberships.AnyAsync(x => x.HospitalId == request.Id, cancellationToken) ||
                await _dbContext.CareAssignments.AnyAsync(x => x.HospitalId == request.Id, cancellationToken) ||
                await _dbContext.Rooms.AnyAsync(x => x.HospitalId == request.Id, cancellationToken);

            if (hasRelations)
            {
                hospital.IsActive = false;
                hospital.UpdatedAt = DateTime.UtcNow;
            }
            else
            {
                _dbContext.Hospitals.Remove(hospital);
            }

            await _dbContext.SaveChangesAsync(cancellationToken);

            return Result<bool>.Success(true);
        }
    }
}