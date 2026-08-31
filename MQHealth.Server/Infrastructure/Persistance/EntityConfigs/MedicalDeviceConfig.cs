using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using MQHealth.Server.Domain.Entities;

namespace MQHealth.Server.Infrastructure.Persistance.EntityConfigs;

public class MedicalDeviceConfig : IEntityTypeConfiguration<MedicalDevice>
{
    public void Configure(EntityTypeBuilder<MedicalDevice> builder)
    {
        builder.ToTable("medical_device");

        builder.HasKey(x => x.Id);

        builder.Property(x => x.Id).HasColumnName("id");
        builder.Property(x => x.HospitalId).HasColumnName("hospital_id");
        builder.Property(x => x.PatientProfileId).HasColumnName("patient_profile_id");

        builder.Property(x => x.DeviceIdentifier)
            .HasColumnName("device_identifier")
            .HasMaxLength(150)
            .IsRequired();

        builder.Property(x => x.Name)
            .HasColumnName("name")
            .HasMaxLength(150);

        builder.Property(x => x.DeviceType)
            .HasColumnName("device_type")
            .HasMaxLength(100);

        builder.Property(x => x.IsActive)
            .HasColumnName("is_active");

        builder.Property(x => x.CreatedAt)
            .HasColumnName("created_at");

        builder.Property(x => x.UpdatedAt)
            .HasColumnName("updated_at");

        builder.HasOne(x => x.Hospital)
            .WithMany()
            .HasForeignKey(x => x.HospitalId)
            .OnDelete(DeleteBehavior.Restrict);

        builder.HasOne(x => x.PatientProfile)
            .WithMany()
            .HasForeignKey(x => x.PatientProfileId)
            .OnDelete(DeleteBehavior.Restrict);

        builder.HasIndex(x => x.DeviceIdentifier)
            .IsUnique();

        builder.HasIndex(x => x.PatientProfileId);

        builder.HasIndex(x => new
        {
            x.PatientProfileId,
            x.IsActive
        });

        builder.HasIndex(x => x.HospitalId);

        builder.HasIndex(x => new
        {
            x.HospitalId,
            x.IsActive
        });

        builder.HasIndex(x => new
        {
            x.HospitalId,
            x.IsActive,
            x.PatientProfileId
        });

        builder.HasIndex(x => new
        {
            x.DeviceIdentifier,
            x.PatientProfileId
        });

        builder.HasIndex(x => new
        {
            x.HospitalId,
            x.PatientProfileId
        });

        builder.HasIndex(x => new
        {
            x.HospitalId,
            x.DeviceIdentifier
        });

        builder.HasIndex(x => x.DeviceType);

        builder.HasIndex(x => x.IsActive);

        builder.HasIndex(x => x.CreatedAt);
    }
}