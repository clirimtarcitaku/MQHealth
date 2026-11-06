using MediatR;
using Microsoft.EntityFrameworkCore;
using MQHealth.Server.Application.Common;
using MQHealth.Server.Application.DTOs;
using MQHealth.Server.Infrastructure.Persistance;

namespace MQHealth.Server.Features.Hospitals.Commands;

public class DeleteHospital
{
    public class Command : IRequest<Result<MessageDto>>, IAuditable
    {
        Guid? IAuditable.AuditTargetId => Id;

        public Guid Id { get; set; }
    }

    public class CommandHandler(AppDbContext dbContext)
        : IRequestHandler<Command, Result<MessageDto>>
    {
        private readonly AppDbContext _dbContext = dbContext;

        public async Task<Result<MessageDto>> Handle(
            Command request,
            CancellationToken cancellationToken)
        {
            var hospital = await _dbContext.Hospitals
                .FirstOrDefaultAsync(x => x.Id == request.Id, cancellationToken);

            if (hospital is null)
            {
                return Result<MessageDto>.Failure(
                    ApiErrorCode.NotFound,
                    "Hospital not found.");
            }

            // Anything that references the hospital through a restricted
            // foreign key keeps it alive; it can only be deactivated.
            var hasRelations =
                await _dbContext.UserHospitalMemberships.AnyAsync(x => x.HospitalId == request.Id, cancellationToken) ||
                await _dbContext.CareAssignments.AnyAsync(x => x.HospitalId == request.Id, cancellationToken) ||
                await _dbContext.Rooms.AnyAsync(x => x.HospitalId == request.Id, cancellationToken) ||
                await _dbContext.MedicalDevices.AnyAsync(x => x.HospitalId == request.Id, cancellationToken) ||
                await _dbContext.PatientHealthMetrics.AnyAsync(x => x.HospitalId == request.Id, cancellationToken) ||
                await _dbContext.PatientHealthStates.AnyAsync(x => x.HospitalId == request.Id, cancellationToken);

            if (hasRelations)
            {
                if (!hospital.IsActive)
                {
                    return Result<MessageDto>.Failure(
                        ApiErrorCode.Conflict,
                        "This hospital is already inactive and still has users, rooms, devices or readings, so it cannot be deleted.");
                }

                hospital.IsActive = false;
                hospital.UpdatedAt = DateTime.UtcNow;

                await _dbContext.SaveChangesAsync(cancellationToken);

                return Result<MessageDto>.Success(new MessageDto
                {
                    Message = "Hospital has related data, so it was deactivated instead of deleted."
                });
            }

            _dbContext.Hospitals.Remove(hospital);

            await _dbContext.SaveChangesAsync(cancellationToken);

            return Result<MessageDto>.Success(new MessageDto
            {
                Message = "Hospital deleted successfully."
            });
        }
    }
}
