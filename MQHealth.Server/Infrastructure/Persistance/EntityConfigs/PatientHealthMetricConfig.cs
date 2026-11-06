using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using MQHealth.Server.Domain.Entities;

namespace MQHealth.Server.Infrastructure.Persistance.EntityConfigs;

public class PatientHealthMetricConfig : IEntityTypeConfiguration<PatientHealthMetric>
{
    public void Configure(EntityTypeBuilder<PatientHealthMetric> builder)
    {
        builder.ToTable("patient_health_metrics");

        builder.HasKey(x => x.Id);

        builder.Property(x => x.Id)
            .HasColumnName("id");

        builder.Property(x => x.MedicalDeviceId)
            .HasColumnName("medical_device_id");

        builder.Property(x => x.HospitalId)
            .HasColumnName("hospital_id");

        builder.Property(x => x.PatientProfileId)
            .HasColumnName("patient_profile_id");

        builder.Property(x => x.MeasuredAtUtc)
            .HasColumnName("measured_at_utc");

        builder.Property(x => x.HeartRateBpm)
            .HasColumnName("heart_rate_bpm");

        builder.Property(x => x.BodyTemperatureCelsius)
            .HasColumnName("body_temperature_celsius")
            .HasPrecision(5, 2);

        builder.Property(x => x.SourceTopic)
            .HasColumnName("source_topic")
            .HasMaxLength(500);

        builder.Property(x => x.RawPayload)
            .HasColumnName("raw_payload")
            .HasColumnType("jsonb");

        builder.Property(x => x.CreatedAt)
            .HasColumnName("created_at");

        builder.HasOne(x => x.MedicalDevice)
            .WithMany(x => x.HealthMetricReadings)
            .HasForeignKey(x => x.MedicalDeviceId)
            .OnDelete(DeleteBehavior.Restrict);

        builder.HasOne(x => x.Hospital)
            .WithMany()
            .HasForeignKey(x => x.HospitalId)
            .OnDelete(DeleteBehavior.Restrict);

        builder.HasOne(x => x.PatientProfile)
            .WithMany()
            .HasForeignKey(x => x.PatientProfileId)
            .OnDelete(DeleteBehavior.Restrict);

        builder.HasIndex(x => new
        {
            x.PatientProfileId,
            x.MeasuredAtUtc
        });

        builder.HasIndex(x => new
        {
            x.HospitalId,
            x.MeasuredAtUtc
        });

        // One reading per device and timestamp: a QoS 1 redelivery of the
        // same message is not stored twice.
        builder.HasIndex(x => new
        {
            x.MedicalDeviceId,
            x.MeasuredAtUtc
        })
        .IsUnique();

        builder.HasIndex(x => new
        {
            x.HospitalId,
            x.PatientProfileId,
            x.MeasuredAtUtc
        });

        builder.HasIndex(x => new
        {
            x.HospitalId,
            x.MedicalDeviceId,
            x.MeasuredAtUtc
        });

        builder.HasIndex(x => new
        {
            x.PatientProfileId,
            x.MedicalDeviceId,
            x.MeasuredAtUtc
        });
    }
}