using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using MQHealth.Server.Domain.Entities;

namespace MQHealth.Server.Infrastructure.Persistance.EntityConfigs;

public class PatientHealthStateConfig : IEntityTypeConfiguration<PatientHealthState>
{
    public void Configure(EntityTypeBuilder<PatientHealthState> builder)
    {
        builder.ToTable("patient_health_state");

        builder.HasKey(x => x.Id);

        builder.Property(x => x.Id)
            .HasColumnName("id");

        builder.Property(x => x.PatientProfileId)
            .HasColumnName("patient_profile_id");

        builder.Property(x => x.HospitalId)
            .HasColumnName("hospital_id");

        builder.Property(x => x.MedicalDeviceId)
            .HasColumnName("medical_device_id");

        builder.Property(x => x.HeartRateBpm)
            .HasColumnName("heart_rate_bpm");

        builder.Property(x => x.BodyTemperatureCelsius)
            .HasColumnName("body_temperature_celsius")
            .HasPrecision(5, 2);

        builder.Property(x => x.MeasuredAtUtc)
            .HasColumnName("measured_at_utc");

        builder.Property(x => x.CreatedAt)
            .HasColumnName("created_at");

        builder.Property(x => x.UpdatedAt)
            .HasColumnName("updated_at");

        builder.HasOne(x => x.PatientProfile)
            .WithMany()
            .HasForeignKey(x => x.PatientProfileId)
            .OnDelete(DeleteBehavior.Restrict);

        builder.HasOne(x => x.Hospital)
            .WithMany()
            .HasForeignKey(x => x.HospitalId)
            .OnDelete(DeleteBehavior.Restrict);

        builder.HasOne(x => x.MedicalDevice)
            .WithMany()
            .HasForeignKey(x => x.MedicalDeviceId)
            .OnDelete(DeleteBehavior.Restrict);

        builder.HasIndex(x => new
        {
            x.PatientProfileId,
            x.MedicalDeviceId
        })
        .IsUnique();

        builder.HasIndex(x => x.HospitalId);

        builder.HasIndex(x => x.MedicalDeviceId);

        builder.HasIndex(x => new
        {
            x.HospitalId,
            x.PatientProfileId
        });

        builder.HasIndex(x => new
        {
            x.HospitalId,
            x.MedicalDeviceId
        });

        builder.HasIndex(x => new
        {
            x.HospitalId,
            x.MeasuredAtUtc
        });
    }
}