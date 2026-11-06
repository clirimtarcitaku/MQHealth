using MediatR;
using Microsoft.EntityFrameworkCore;
using MQHealth.Server.Application.Common;
using MQHealth.Server.Application.DTOs;
using MQHealth.Server.Infrastructure.Persistance;

namespace MQHealth.Server.Features.Doctor.Queries;

public class GetMyDoctorProfile
{
    public class Query : IRequest<Result<DoctorProfileDto>>
    {
        public Guid UserId { get; set; }
    }

    public class QueryHandler(AppDbContext context)
        : IRequestHandler<Query, Result<DoctorProfileDto>>
    {
        public async Task<Result<DoctorProfileDto>> Handle(
            Query request,
            CancellationToken cancellationToken)
        {
            var profile = await context.DoctorProfiles
                .AsNoTracking()
                .Where(x => x.UserId == request.UserId)
                .Select(x => new DoctorProfileDto
                {
                    Specialty = x.Specialty,
                    LicenseNumber = x.LicenseNumber,
                    Biography = x.Biography,
                    IsCompleted = x.IsCompleted
                })
                .FirstOrDefaultAsync(cancellationToken);

            return profile == null
                ? Result<DoctorProfileDto>.Failure(ApiErrorCode.NotFound, "Doctor profile not found.")
                : Result<DoctorProfileDto>.Success(profile);
        }
    }
}
