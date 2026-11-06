using MQHealth.Server.Application.DTOs;
using MQHealth.Server.Domain.Entities;

namespace MQHealth.Server.Features.Profile;

public static class ProfileMapping
{
    public static ProfileDto ToProfileDto(this User user) => new()
    {
        Id = user.Id,
        FirstName = user.FirstName,
        LastName = user.LastName,
        Email = user.Email!,
        HomeAddress = user.HomeAddress,
        ProfilePictureUrl = user.ProfilePictureUrl,
        Role = user.Role.ToString(),
        Status = user.Status.ToString(),
        CreatedAt = user.CreatedAt,
        UpdatedAt = user.UpdatedAt
    };
}
