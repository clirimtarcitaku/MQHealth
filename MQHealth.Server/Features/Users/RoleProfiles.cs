using Microsoft.EntityFrameworkCore;
using MQHealth.Server.Domain.Entities;
using MQHealth.Server.Domain.Enums;
using MQHealth.Server.Infrastructure.Persistance;

namespace MQHealth.Server.Features.Users;

public static class RoleProfiles
{
    /// <summary>
    /// Adds the empty doctor or patient profile a user of that role needs
    /// (completed later during onboarding). Call SaveChanges afterwards.
    /// </summary>
    public static async Task AddMissingAsync(
        AppDbContext dbContext,
        User user,
        CancellationToken cancellationToken)
    {
        var now = DateTime.UtcNow;

        if (user.Role == UserRole.Doctor &&
            !await dbContext.DoctorProfiles.AnyAsync(x => x.UserId == user.Id, cancellationToken))
        {
            dbContext.DoctorProfiles.Add(new DoctorProfile
            {
                Id = Guid.NewGuid(),
                UserId = user.Id,
                IsCompleted = false,
                CreatedAt = now,
                UpdatedAt = now
            });
        }

        if (user.Role == UserRole.Patient &&
            !await dbContext.PatientProfiles.AnyAsync(x => x.UserId == user.Id, cancellationToken))
        {
            dbContext.PatientProfiles.Add(new PatientProfile
            {
                Id = Guid.NewGuid(),
                UserId = user.Id,
                IsCompleted = false,
                CreatedAt = now,
                UpdatedAt = now
            });
        }
    }
}
