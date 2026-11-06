using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;
using MQHealth.Server.Domain.Entities;
using MQHealth.Server.Domain.Enums;
using MQHealth.Server.Infrastructure.Mqtt;
using MQHealth.Server.Infrastructure.Realtime;

namespace MQHealth.Server.Tests;

public class LiveVitalsTests
{
    private static Task<TelemetryIngestResult> Ingest(TestHost host, string topic, MqttHealthMetricPayload payload) =>
        host.Run(sp => sp.GetRequiredService<TelemetryIngestor>().IngestAsync(topic, payload, "{}"));

    private static Task<Guid> DoctorProfileIdAsync(TestHost host, Guid userId) =>
        host.Db(db => db.DoctorProfiles.Where(x => x.UserId == userId).Select(x => x.Id).SingleAsync());

    private static Task AssignAsync(TestHost host, Guid doctorProfileId, Guid patientProfileId, Guid hospitalId, bool active) =>
        host.Db(async db =>
        {
            db.CareAssignments.Add(new CareAssignment
            {
                Id = Guid.NewGuid(),
                DoctorProfileId = doctorProfileId,
                PatientProfileId = patientProfileId,
                HospitalId = hospitalId,
                Status = active ? CareAssignmentStatus.Active : CareAssignmentStatus.Ended,
                AssignedAt = DateTime.UtcNow.AddDays(-1),
                EndedAt = active ? null : DateTime.UtcNow.AddHours(-1)
            });
            await db.SaveChangesAsync();
        });

    [Fact]
    public async Task Stored_reading_is_queued_once_and_duplicates_are_not()
    {
        await using var host = new TestHost();
        var hospital = await host.AddHospitalAsync();
        var patient = await host.AddUserAsync(UserRole.Patient, hospitalId: hospital.Id);
        var patientProfileId = await host.PatientProfileIdAsync(patient.Id);
        var device = await host.AddDeviceAsync(hospital.Id, patientProfileId);
        var topic = $"mqhealth/hospitals/{hospital.Id}/patients/{patientProfileId}/devices/{device.DeviceIdentifier}/metrics";
        var payload = new MqttHealthMetricPayload { MeasuredAtUtc = DateTime.UtcNow, HeartRateBpm = 80 };

        await Ingest(host, topic, payload);
        await Ingest(host, topic, payload);

        var reading = Assert.Single(host.Vitals.Published);
        Assert.Equal(patientProfileId, reading.PatientProfileId);
        Assert.Equal(device.Id, reading.MedicalDeviceId);
        Assert.Equal(80, reading.HeartRateBpm);
    }

    [Fact]
    public async Task Reading_goes_to_the_patient_and_actively_assigned_doctors_only()
    {
        await using var host = new TestHost();
        var hospital = await host.AddHospitalAsync();
        var otherHospital = await host.AddHospitalAsync();
        var patient = await host.AddUserAsync(UserRole.Patient, hospitalId: hospital.Id);
        var patientProfileId = await host.PatientProfileIdAsync(patient.Id);

        var assigned = await host.AddUserAsync(UserRole.Doctor, hospitalId: hospital.Id);
        var ended = await host.AddUserAsync(UserRole.Doctor, hospitalId: hospital.Id);
        var elsewhere = await host.AddUserAsync(UserRole.Doctor, hospitalId: otherHospital.Id);

        await AssignAsync(host, await DoctorProfileIdAsync(host, assigned.Id), patientProfileId, hospital.Id, active: true);
        await AssignAsync(host, await DoctorProfileIdAsync(host, ended.Id), patientProfileId, hospital.Id, active: false);
        await AssignAsync(host, await DoctorProfileIdAsync(host, elsewhere.Id), patientProfileId, otherHospital.Id, active: true);

        var reading = new VitalsReading(hospital.Id, patientProfileId, Guid.NewGuid(), DateTime.UtcNow, 70, null);

        var recipients = await host.Db(db => VitalsBroadcaster.FindRecipientsAsync(db, reading));

        Assert.Equal(
            new[] { patient.Id.ToString(), assigned.Id.ToString() }.Order(),
            recipients.Order());
    }
}
