using FluentValidation;
using MediatR;
using Microsoft.EntityFrameworkCore;
using MQHealth.Server.Application.Common;
using MQHealth.Server.Application.DTOs;
using MQHealth.Server.Domain.Enums;
using MQHealth.Server.Infrastructure.Persistance;

namespace MQHealth.Server.Features.Users.Queries;

public class GetAllUsers
{
    public class Query : IRequest<Result<PagedResult<UserDto>>>
    {
        public DateTime? From { get; set; }
        public DateTime? To { get; set; }
        public string? Search { get; set; }
        public UserRole[] Roles { get; set; } = Array.Empty<UserRole>();
        public UserStatus[] Statuses { get; set; } = Array.Empty<UserStatus>();
        public string? SortBy { get; set; } = "createdAt";
        public string? SortDirection { get; set; } = "desc";
        public int PageIndex { get; set; }
        public int PageSize { get; set; } = 10;
    }

    public class QueryValidator : AbstractValidator<Query>
    {
        public QueryValidator()
        {
            RuleFor(x => x.From)
                .LessThanOrEqualTo(x => x.To)
                .When(x => x.From.HasValue && x.To.HasValue)
                .WithMessage("From date cannot be after To date.");
            RuleForEach(x => x.Roles)
                .IsInEnum()
                .WithMessage("Invalid role selected.");
            RuleForEach(x => x.Statuses)
                .IsInEnum()
                .WithMessage("Invalid status selected.");
            RuleFor(x => x.SortDirection)
                .Must(x =>
                    string.IsNullOrWhiteSpace(x) ||
                    x.Equals("asc", StringComparison.OrdinalIgnoreCase) ||
                    x.Equals("desc", StringComparison.OrdinalIgnoreCase))
                .WithMessage("Sort direction must be asc or desc.");
            RuleFor(x => x.PageIndex)
                .GreaterThanOrEqualTo(0)
                .WithMessage("Page index cannot be negative.");
            RuleFor(x => x.PageSize)
                .InclusiveBetween(1, 100)
                .WithMessage("Page size must be between 1 and 100.");
        }
    }

    public class QueryHandler(AppDbContext context)
        : IRequestHandler<Query, Result<PagedResult<UserDto>>>
    {
        private readonly AppDbContext _context = context;

        public async Task<Result<PagedResult<UserDto>>> Handle(
            Query request,
            CancellationToken cancellationToken)
        {
            if (request.From.HasValue &&
                request.To.HasValue &&
                request.From.Value > request.To.Value)
            {
                return Result<PagedResult<UserDto>>.Failure(
                    ApiErrorCode.BadRequest,
                    "From date cannot be after To date.");
            }

            var query =
                _context.Users
                    .AsNoTracking()
                    .AsQueryable();

            var fromUtc = NormalizeToUtc(request.From);
            var toUtc = NormalizeToUtc(request.To);

            if (fromUtc.HasValue)
            {
                query =
                    query.Where(x => x.CreatedAt >= fromUtc.Value);
            }

            if (toUtc.HasValue)
            {
                query =
                    query.Where(x => x.CreatedAt <= toUtc.Value);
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

            if (request.Roles.Length > 0)
            {
                query =
                    query.Where(x => request.Roles.Contains(x.Role));
            }

            if (request.Statuses.Length > 0)
            {
                query =
                    query.Where(x => request.Statuses.Contains(x.Status));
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

            var totalCount =
                await query.CountAsync(cancellationToken);

            var users =
                await query
                    .Skip(request.PageIndex * request.PageSize)
                    .Take(request.PageSize)
                    .Select(x => new UserDto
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
                    .ToListAsync(cancellationToken);

            return Result<PagedResult<UserDto>>.Success(new PagedResult<UserDto>
            {
                Items = users,
                TotalCount = totalCount,
                PageIndex = request.PageIndex,
                PageSize = request.PageSize
            });
        }

        private static DateTime? NormalizeToUtc(DateTime? dateTime)
        {
            if (!dateTime.HasValue)
            {
                return null;
            }

            return dateTime.Value.Kind switch
            {
                DateTimeKind.Utc => dateTime.Value,
                DateTimeKind.Local => dateTime.Value.ToUniversalTime(),
                _ => DateTime.SpecifyKind(dateTime.Value, DateTimeKind.Utc)
            };
        }
    }
}