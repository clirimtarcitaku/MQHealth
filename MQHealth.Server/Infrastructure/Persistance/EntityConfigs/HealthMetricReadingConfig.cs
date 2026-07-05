using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using MQHealth.Server.Domain.Entities;

namespace MQHealth.Server.Infrastructure.Persistance.EntityConfigs;

public class HealthMetricReadingConfig : IEntityTypeConfiguration<HealthMetricReading>
{
    public void Configure(EntityTypeBuilder<HealthMetricReading> builder)
    {
        builder.ToTable("health_metric_reading");

        builder.HasKey(x => x.Id);

        builder.Property(x => x.Id).HasColumnName("id");
        builder.Property(x => x.MedicalDeviceId).HasColumnName("medical_device_id");
        builder.Property(x => x.HospitalId).HasColumnName("hospital_id");
        builder.Property(x => x.PatientProfileId).HasColumnName("patient_profile_id");

        builder.Property(x => x.MeasuredAtUtc).HasColumnName("measured_at_utc");

        builder.Property(x => x.HeartRateBpm).HasColumnName("heart_rate_bpm");
        builder.Property(x => x.Spo2Percentage).HasColumnName("spo2_percentage");

        builder.Property(x => x.BodyTemperatureCelsius)
            .HasColumnName("body_temperature_celsius")
            .HasPrecision(5, 2);

        builder.Property(x => x.SystolicBloodPressure).HasColumnName("systolic_blood_pressure");
        builder.Property(x => x.DiastolicBloodPressure).HasColumnName("diastolic_blood_pressure");
        builder.Property(x => x.RespiratoryRate).HasColumnName("respiratory_rate");

        builder.Property(x => x.SourceTopic)
            .HasColumnName("source_topic")
            .HasMaxLength(500);

        builder.Property(x => x.RawPayload)
            .HasColumnName("raw_payload")
            .HasColumnType("jsonb");

        builder.Property(x => x.CreatedAt).HasColumnName("created_at");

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

        builder.HasIndex(x => x.PatientProfileId);
        builder.HasIndex(x => x.HospitalId);
        builder.HasIndex(x => x.MedicalDeviceId);
        builder.HasIndex(x => x.MeasuredAtUtc);
    }
}