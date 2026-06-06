using MediatR;
using Microsoft.AspNetCore.Identity;
using MQHealth.Server.Application.Responses;

namespace MQHealth.Server.Features.Auth.Commands.User.Register;

public class RegisterCommandHandler(
    UserManager<MQHealth.Server.Domain.Entities.User> userManager)
    : IRequestHandler<RegisterCommand, AuthResponse>
{
    private readonly UserManager<MQHealth.Server.Domain.Entities.User> _userManager = userManager;

    public async Task<AuthResponse> Handle(
        RegisterCommand request,
        CancellationToken cancellationToken)
    {
        var existingUser =
            await _userManager.FindByEmailAsync(request.Email);

        if (existingUser != null)
        {
            return new AuthResponse
            {
                Success = false,
                Message = "Email already exists"
            };
        }

        var user = new MQHealth.Server.Domain.Entities.User
        {
            FirstName = request.FirstName,
            LastName = request.LastName,
            Email = request.Email,
            UserName = request.Email,
            IsApproved = false,
            Rejected = false
        };

        var result = await _userManager.CreateAsync(user, request.Password);

        if (!result.Succeeded)
        {
            return new AuthResponse
            {
                Success = false,
                Message = string.Join(
                    "; ",
                    result.Errors.Select(x => x.Description))
            };
        }

        await _userManager.AddToRoleAsync(user, request.Role.ToString());

        return new AuthResponse
        {
            Success = true,
            Message = "Registration request submitted successfully. Await admin approval."
        };
    }
}
