using FluentValidation;
using MediatR;
using Microsoft.EntityFrameworkCore;
using MQHealth.Server.Application.Common;
using MQHealth.Server.Infrastructure.Persistance;

namespace MQHealth.Server.Features.Rooms.Commands;

public class DeleteRoom
{
    public class Command : IRequest<Result<bool>>
    {
        public Guid HospitalId { get; set; }
        public Guid RoomId { get; set; }
    }

    public class CommandValidator : AbstractValidator<Command>
    {
        public CommandValidator()
        {
            RuleFor(x => x.HospitalId)
                .NotEmpty()
                .WithMessage("Hospital id is required.");

            RuleFor(x => x.RoomId)
                .NotEmpty()
                .WithMessage("Room id is required.");
        }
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
                .AsNoTracking()
                .FirstOrDefaultAsync(
                    x => x.Id == request.HospitalId,
                    cancellationToken);

            if (hospital is null)
            {
                return Result<bool>.Failure(
                    ApiErrorCode.NotFound,
                    "Hospital not found.");
            }

            if (!hospital.IsActive)
            {
                return Result<bool>.Failure(
                    ApiErrorCode.ValidationError,
                    "Cannot delete rooms for an inactive hospital. Activate the hospital first.");
            }

            var room = await _dbContext.Rooms
                .FirstOrDefaultAsync(
                    x => x.Id == request.RoomId &&
                         x.HospitalId == request.HospitalId,
                    cancellationToken);

            if (room is null)
            {
                return Result<bool>.Failure(
                    ApiErrorCode.NotFound,
                    "Room not found.");
            }

            _dbContext.Rooms.Remove(room);

            await _dbContext.SaveChangesAsync(cancellationToken);

            return Result<bool>.Success(true);
        }
    }
}