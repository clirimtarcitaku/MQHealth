using MediatR;

namespace MQHealth.Server.Features.Auth.Commands.User.GetPendingUsers;

public class GetPendingUsersCommand : IRequest<List<Domain.Entities.User>>
{
    public DateTime? CreationDateFrom { get; set; }
    public DateTime? CreationDateTo { get; set; }
}
