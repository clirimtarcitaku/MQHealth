using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.SignalR;
using MQHealth.Server.Infrastructure.Authentication;

namespace MQHealth.Server.Infrastructure.Realtime;

/// <summary>
/// Server-to-client only: pushes new readings ("vitals") to the patient
/// and to the doctors currently assigned to them. Who receives a reading is
/// decided per reading by <see cref="VitalsBroadcaster"/>, so nothing has to
/// be joined or left here.
/// </summary>
[Authorize]
public class VitalsHub : Hub
{
    public const string Path = "/hubs/vitals";
    public const string ReadingMethod = "vitals";

    public override Task OnConnectedAsync()
    {
        // Same rule as the REST API: no data before the temporary password is replaced.
        if (Context.User?.HasClaim(PasswordChangeClaim.Type, "true") == true)
        {
            Context.Abort();
        }

        return base.OnConnectedAsync();
    }
}
