using FluentValidation;
using MediatR;
using Microsoft.EntityFrameworkCore;
using MQHealth.Server.Application.DTOs;
using MQHealth.Server.Domain.Enums;
using MQHealth.Server.Infrastructure.Persistance;

namespace MQHealth.Server.Features.Users.Queries;

public class GetAllUsers
{
    public class Query : IRequest<List<UserDto>>
    {
        public DateTime? From { get; set; }
        public DateTime? To { get; set; }

        public string? Search { get; set; }
        public string? Role { get; set; }
        public string? Status { get; set; }

        public string? SortBy { get; set; } = "createdAt";
        public string? SortDirection { get; set; } = "desc";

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
                    .AsQueryable();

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

            if (!string.IsNullOrWhiteSpace(request.Search))
            {
                var search = request.Search.Trim().ToLower();

                query =
                    query.Where(x =>
                        x.FirstName.ToLower().Contains(search) ||
                        x.LastName.ToLower().Contains(search) ||
                        (x.FirstName + " " + x.LastName).ToLower().Contains(search) ||
                        x.Email!.ToLower().Contains(search));
            }

            if (!string.IsNullOrWhiteSpace(request.Role) &&
                Enum.TryParse<UserRole>(request.Role, true, out var parsedRole))
            {
                query =
                    query.Where(x => x.Role == parsedRole);
            }

            if (!string.IsNullOrWhiteSpace(request.Status) &&
                Enum.TryParse<UserStatus>(request.Status, true, out var parsedStatus))
            {
                query =
                    query.Where(x => x.Status == parsedStatus);
            }

            var sortBy =
                request.SortBy?.Trim().ToLower() ?? "createdat";

            var sortDirection =
                request.SortDirection?.Trim().ToLower() ?? "desc";

            var descending =
                sortDirection == "desc";

            query =
                sortBy switch
                {
                    "firstname" => descending
                        ? query.OrderByDescending(x => x.FirstName)
                        : query.OrderBy(x => x.FirstName),

                    "lastname" => descending
                        ? query.OrderByDescending(x => x.LastName)
                        : query.OrderBy(x => x.LastName),

                    "email" => descending
                        ? query.OrderByDescending(x => x.Email)
                        : query.OrderBy(x => x.Email),

                    "role" => descending
                        ? query.OrderByDescending(x => x.Role)
                        : query.OrderBy(x => x.Role),

                    "status" => descending
                        ? query.OrderByDescending(x => x.Status)
                        : query.OrderBy(x => x.Status),

                    "updatedat" => descending
                        ? query.OrderByDescending(x => x.UpdatedAt)
                        : query.OrderBy(x => x.UpdatedAt),

                    _ => descending
                        ? query.OrderByDescending(x => x.CreatedAt)
                        : query.OrderBy(x => x.CreatedAt),
                };

            return await query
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
                    Status = x.Status.ToString(),
                    CreatedAt = x.CreatedAt,
                    UpdatedAt = x.UpdatedAt
                })
                .ToListAsync(cancellationToken);
        }
    }
}