using FluentValidation;
using MediatR;
using Microsoft.EntityFrameworkCore;
using MQHealth.Server.Application.DTOs;
using MQHealth.Server.Infrastructure.Persistance;

namespace MQHealth.Server.Features.Users.Queries;

public class GetPendingUsers
{
    public class Query : IRequest<List<UserDto>>
    {
        public DateTime? From { get; set; }
        public DateTime? To { get; set; }
        public int PageIndex { get; set; } = 0;
        public int PageSize { get; set; } = 10;
    }

    public class QueryValidator : AbstractValidator<Query>
    {
        public QueryValidator()
        {
            RuleFor(x => x.From)
                .LessThanOrEqualTo(x => x.To)
                .When(x => x.From.HasValue && x.To.HasValue)
                .WithMessage("From must be less than or equal to To.");

            RuleFor(x => x.PageIndex)
                .GreaterThanOrEqualTo(0)
                .WithMessage("PageIndex must be greater than or equal to 0.");

            RuleFor(x => x.PageSize)
                .GreaterThan(0)
                .LessThanOrEqualTo(100)
                .WithMessage("PageSize must be between 1 and 100.");
        }
    }

    public class QueryHandler(AppDbContext context)
        : IRequestHandler<Query, List<UserDto>>
    {
        private readonly AppDbContext _context = context;

        public async Task<List<UserDto>> Handle(
            Query request,
            CancellationToken cancellationToken)
        {
            var query =
                _context.Users
                    .AsNoTracking()
                    .Where(x => !x.Rejected && !x.IsApproved);

            if (request.From.HasValue)
            {
                query =
                    query.Where(x => x.CreatedAt >= request.From.Value);
            }

            if (request.To.HasValue)
            {
                query =
                    query.Where(x => x.CreatedAt <= request.To.Value);
            }

            return await query
                .OrderByDescending(x => x.CreatedAt)
                .Skip(request.PageIndex * request.PageSize)
                .Take(request.PageSize)
                .Select(x => new UserDto
                {
                    Id = x.Id,
                    FirstName = x.FirstName,
                    LastName = x.LastName,
                    Email = x.Email!,
                    HomeAddress = x.HomeAddress,
                    Role = x.Role.ToString(),
                    IsApproved = x.IsApproved,
                    Rejected = x.Rejected,
                    CreatedAt = x.CreatedAt,
                    UpdatedAt = x.UpdatedAt
                })
                .ToListAsync(cancellationToken);
        }
    }
}