using MediatR;
using MQHealth.Server.Application.Common;
using MQHealth.Server.Infrastructure.Authentication;

namespace MQHealth.Server.Features.Auth.Commands;

public class Logout
{
    public class Command : IRequest<Result<bool>>
    {
        public required string Token { get; set; }
    }

    public class CommandHandler(
        IRefreshTokenService refreshTokenService)
        : IRequestHandler<Command, Result<bool>>
    {
        private readonly IRefreshTokenService _refreshTokenService = refreshTokenService;

        public async Task<Result<bool>> Handle(
            Command request,
            CancellationToken cancellationToken)
        {
            await _refreshTokenService.RevokeAsync(
                request.Token,
                cancellationToken);

            return Result<bool>.Success(true);
        }
    }
}
