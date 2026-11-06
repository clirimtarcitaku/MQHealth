namespace MQHealth.Server.Infrastructure.Realtime;

public interface IVitalsPublisher
{
    /// <summary>Queues a stored reading for live delivery; never blocks.</summary>
    void Publish(VitalsReading reading);
}
