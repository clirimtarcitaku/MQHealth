using FluentValidation;
using MediatR;
using Microsoft.EntityFrameworkCore;
using MQHealth.Server.Application.Common;
using MQHealth.Server.Application.DTOs;
using MQHealth.Server.Infrastructure.Persistance;

namespace MQHealth.Server.Features.Profile.Queries;

public class GetProfile
{
    public class Query : IRequest<Result<ProfileDto>>
    {
        public Guid RequestedUserId { get; set; }
        public Guid CurrentUserId { get; set; }
    }

    public class QueryValidator : AbstractValidator<Query>
    {
        public QueryValidator()
        {
            RuleFor(x => x.RequestedUserId)
                .NotEmpty()
                .WithMessage("Requested user id is required.");
            RuleFor(x => x.CurrentUserId)
                .NotEmpty()
                .WithMessage("Current user id is required.");
        }
    }

    public class QueryHandler(AppDbContext context)
        : IRequestHandler<Query, Result<ProfileDto>>
    {
        private readonly AppDbContext _context = context;

        public async Task<Result<ProfileDto>> Handle(
            Query request,
            CancellationToken cancellationToken)
        {
            if (request.RequestedUserId != request.CurrentUserId)
            {
                return Result<ProfileDto>.Failure(
                    ApiErrorCode.Forbidden,
                    "You are not allowed to access this profile.");
            }

            var profile =
                await _context.Users
                    .AsNoTracking()
                    .Where(x => x.Id == request.RequestedUserId)
                    .Select(x => new ProfileDto
                    {
                        Id = x.Id,
                        FirstName = x.FirstName,
                        LastName = x.LastName,
                        Email = x.Email!,
                        HomeAddress = x.HomeAddress,
                        ProfilePictureUrl = x.ProfilePictureUrl,
                        Role = x.Role.ToString(),
                        Status = x.Status.ToString(),
                        CreatedAt = x.CreatedAt,
                        UpdatedAt = x.UpdatedAt
                    })
                    .FirstOrDefaultAsync(cancellationToken);

            if (profile == null)
            {
                return Result<ProfileDto>.Failure(
                    ApiErrorCode.NotFound,
                    "Profile not found.");
            }

            return Result<ProfileDto>.Success(profile);
        }
    }
}