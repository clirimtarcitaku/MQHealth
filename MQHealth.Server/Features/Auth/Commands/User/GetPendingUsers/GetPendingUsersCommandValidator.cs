using FluentValidation;

namespace MQHealth.Server.Features.Auth.Commands.User.GetPendingUsers;

public class GetPendingUsersCommandValidator : AbstractValidator<GetPendingUsersCommand>
{
    public GetPendingUsersCommandValidator()
    {
        RuleFor(x => x.CreationDateFrom)
            .LessThanOrEqualTo(x => x.CreationDateTo)
            .When(x => x.CreationDateFrom.HasValue && x.CreationDateTo.HasValue)
            .WithMessage("CreationDateFrom must be less than or equal to CreationDateTo.");
    }
}
