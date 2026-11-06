using System.Threading.Channels;
using Microsoft.AspNetCore.SignalR;
using Microsoft.EntityFrameworkCore;
using MQHealth.Server.Domain.Enums;
using MQHealth.Server.Infrastructure.Persistance;

namespace MQHealth.Server.Infrastructure.Realtime;

/// <summary>
/// Queues stored readings and pushes them to connected clients in the
/// background, so MQTT ingestion never waits for SignalR. When clients
/// cannot keep up the oldest queued readings are dropped; they are still in
/// the database and the next fetch shows them.
/// </summary>
public class VitalsBroadcaster(
    IServiceScopeFactory scopeFactory,
    IHubContext<VitalsHub> hubContext,
    ILogger<VitalsBroadcaster> logger)
        : BackgroundService, IVitalsPublisher
{
    private readonly Channel<VitalsReading> _queue =
        Channel.CreateBounded<VitalsReading>(new BoundedChannelOptions(10_000)
        {
            FullMode = BoundedChannelFullMode.DropOldest,
            SingleReader = true
        });

    public void Publish(VitalsReading reading) => _queue.Writer.TryWrite(reading);

    protected override async Task ExecuteAsync(CancellationToken stoppingToken)
    {
        await foreach (var reading in _queue.Reader.ReadAllAsync(stoppingToken))
        {
            try
            {
                await using var scope = scopeFactory.CreateAsyncScope();
                var dbContext = scope.ServiceProvider.GetRequiredService<AppDbContext>();

                var recipients = await FindRecipientsAsync(dbContext, reading, stoppingToken);

                if (recipients.Count > 0)
                {
                    await hubContext.Clients
                        .Users(recipients)
                        .SendAsync(VitalsHub.ReadingMethod, reading, stoppingToken);
                }
            }
            catch (Exception ex) when (ex is not OperationCanceledException)
            {
                logger.LogError(ex, "Could not push reading for patient {PatientProfileId}.", reading.PatientProfileId);
            }
        }
    }

    /// <summary>
    /// The patient, plus every doctor with an active assignment for this
    /// patient at this hospital, as long as their account is approved.
    /// Looked up per reading, so an ended assignment or a rejected account
    /// stops the stream immediately, even on an already open connection.
    /// </summary>
    public static async Task<List<string>> FindRecipientsAsync(
        AppDbContext dbContext,
        VitalsReading reading,
        CancellationToken cancellationToken = default)
    {
        var patientUserIds = dbContext.PatientProfiles
            .Where(x =>
                x.Id == reading.PatientProfileId &&
                x.User.Status == UserStatus.Approved)
            .Select(x => x.UserId);

        var doctorUserIds = dbContext.CareAssignments
            .Where(x =>
                x.PatientProfileId == reading.PatientProfileId &&
                x.HospitalId == reading.HospitalId &&
                x.Status == CareAssignmentStatus.Active &&
                x.EndedAt == null &&
                x.DoctorProfile.User.Status == UserStatus.Approved)
            .Select(x => x.DoctorProfile.UserId);

        var userIds = await patientUserIds
            .Union(doctorUserIds)
            .ToListAsync(cancellationToken);

        return userIds.Select(x => x.ToString()).ToList();
    }
}
