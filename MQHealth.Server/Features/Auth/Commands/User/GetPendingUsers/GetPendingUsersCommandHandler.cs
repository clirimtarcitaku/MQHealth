using MediatR;
using Microsoft.EntityFrameworkCore;
using MQHealth.Server.Infrastructure.Persistance;

namespace MQHealth.Server.Features.Auth.Commands.User.GetPendingUsers;

public class GetPendingUsersCommandHandler(AppDbContext context) : IRequestHandler<GetPendingUsersCommand, List<Domain.Entities.User>>
{
    private readonly AppDbContext _context = context;
    public async Task<List<Domain.Entities.User>> Handle(GetPendingUsersCommand request, CancellationToken cancellationToken)
    {
        var query = _context.Users.Where(x => !x.Rejected && !x.IsApproved);

        if (request.CreationDateFrom.HasValue)
        {
            query = query.Where(x => x.CreatedAt >= request.CreationDateFrom.Value);
        }

        if (request.CreationDateTo.HasValue)
        {
            query = query.Where(x => x.CreatedAt <= request.CreationDateTo.Value);
        }

        query = query.OrderByDescending(x => x.CreatedAt);

        return await query.ToListAsync(cancellationToken);
    }
}
