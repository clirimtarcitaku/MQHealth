using MediatR;
using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;
using MQHealth.Server.Application.Common;
using MQHealth.Server.Application.DTOs;
using MQHealth.Server.Domain.Entities;
using MQHealth.Server.Domain.Enums;
using MQHealth.Server.Infrastructure.Persistance;

namespace MQHealth.Server.Features.Onboarding.Queries;

public class GetOnboardingStatus
{
    public class Query : IRequest<Result<OnboardingStatusDto>>
    {
        public Guid UserId { get; set; }
    }

    public class QueryHandler(
        UserManager<User> userManager,
        AppDbContext dbContext)
        : IRequestHandler<Query, Result<OnboardingStatusDto>>
    {
        private readonly UserManager<User> _userManager = userManager;
        private readonly AppDbContext _dbContext = dbContext;

        public async Task<Result<OnboardingStatusDto>> Handle(
            Query query,
            CancellationToken cancellationToken)
        {
            var user =
                await _userManager.FindByIdAsync(query.UserId.ToString());

            if (user == null)
            {
                return Result<OnboardingStatusDto>.Failure(
                    ApiErrorCode.NotFound,
                    "User not found.");
            }

            if (user.Status != UserStatus.Approved)
            {
                return Result<OnboardingStatusDto>.Failure(
                    ApiErrorCode.Forbidden,
                    "Account is not approved.");
            }

            if (user.Role == UserRole.Admin)
            {
                return Result<OnboardingStatusDto>.Success(
                    new OnboardingStatusDto
                    {
                        RequiresProfileCompletion = false
                    });
            }

            if (user.Role == UserRole.Doctor)
            {
                var doctorProfile =
                    await _dbContext.DoctorProfiles
                        .FirstOrDefaultAsync(
                            x => x.UserId == user.Id,
                            cancellationToken);

                if (doctorProfile == null)
                {
                    doctorProfile = new DoctorProfile
                    {
                        Id = Guid.NewGuid(),
                        UserId = user.Id,
                        IsCompleted = false,
                        CreatedAt = DateTime.UtcNow,
                        UpdatedAt = DateTime.UtcNow
                    };

                    _dbContext.DoctorProfiles.Add(doctorProfile);

                    await _dbContext.SaveChangesAsync(cancellationToken);
                }

                return Result<OnboardingStatusDto>.Success(
                    new OnboardingStatusDto
                    {
                        RequiresProfileCompletion = !doctorProfile.IsCompleted
                    });
            }

            if (user.Role == UserRole.Patient)
            {
                var patientProfile =
                    await _dbContext.PatientProfiles
                        .FirstOrDefaultAsync(
                            x => x.UserId == user.Id,
                            cancellationToken);

                if (patientProfile == null)
                {
                    patientProfile = new PatientProfile
                    {
                        Id = Guid.NewGuid(),
                        UserId = user.Id,
                        IsCompleted = false,
                        CreatedAt = DateTime.UtcNow,
                        UpdatedAt = DateTime.UtcNow
                    };

                    _dbContext.PatientProfiles.Add(patientProfile);

                    await _dbContext.SaveChangesAsync(cancellationToken);
                }

                return Result<OnboardingStatusDto>.Success(
                    new OnboardingStatusDto
                    {
                        RequiresProfileCompletion = !patientProfile.IsCompleted
                    });
            }

            return Result<OnboardingStatusDto>.Failure(
                ApiErrorCode.BadRequest,
                "Invalid user role.");
        }
    }
}