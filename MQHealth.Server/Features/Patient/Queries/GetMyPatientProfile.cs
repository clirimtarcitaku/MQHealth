using MediatR;
using Microsoft.EntityFrameworkCore;
using MQHealth.Server.Application.Common;
using MQHealth.Server.Application.DTOs;
using MQHealth.Server.Infrastructure.Persistance;

namespace MQHealth.Server.Features.Patient.Queries;

public class GetMyPatientProfile
{
    public class Query : IRequest<Result<PatientProfileDto>>
    {
        public Guid UserId { get; set; }
    }

    public class QueryHandler(AppDbContext context)
        : IRequestHandler<Query, Result<PatientProfileDto>>
    {
        public async Task<Result<PatientProfileDto>> Handle(
            Query request,
            CancellationToken cancellationToken)
        {
            var profile = await context.PatientProfiles
                .AsNoTracking()
                .Where(x => x.UserId == request.UserId)
                .Select(x => new
                {
                    x.DateOfBirth,
                    x.Gender,
                    x.EmergencyContactName,
                    x.EmergencyContactPhone,
                    x.Mrn,
                    x.IsCompleted
                })
                .FirstOrDefaultAsync(cancellationToken);

            if (profile == null)
            {
                return Result<PatientProfileDto>.Failure(ApiErrorCode.NotFound, "Patient profile not found.");
            }

            return Result<PatientProfileDto>.Success(new PatientProfileDto
            {
                DateOfBirth = profile.DateOfBirth,
                Gender = profile.Gender?.ToString(),
                GenderValue = profile.Gender.HasValue ? (int)profile.Gender.Value : null,
                EmergencyContactName = profile.EmergencyContactName,
                EmergencyContactPhone = profile.EmergencyContactPhone,
                Mrn = profile.Mrn,
                IsCompleted = profile.IsCompleted
            });
        }
    }
}
