using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using MQHealth.Server.Domain.Entities;

namespace MQHealth.Server.Infrastructure.Persistance.EntityConfigs;

public class DoctorProfileConfig : IEntityTypeConfiguration<DoctorProfile>
{
    public void Configure(EntityTypeBuilder<DoctorProfile> builder)
    {
        builder.ToTable("doctor_profile");

        builder.HasKey(x => x.Id);

        builder.Property(x => x.Id)
            .HasColumnName("id");

        builder.Property(x => x.UserId)
            .HasColumnName("user_id");

        builder.Property(x => x.Specialty)
            .HasColumnName("specialty")
            .HasMaxLength(150);

        builder.Property(x => x.LicenseNumber)
            .HasColumnName("license_number")
            .HasMaxLength(100);

        builder.Property(x => x.Biography)
            .HasColumnName("biography")
            .HasMaxLength(1000);

        builder.Property(x => x.IsCompleted)
            .HasColumnName("is_completed")
            .HasDefaultValue(false);

        builder.Property(x => x.CreatedAt)
            .HasColumnName("created_at");

        builder.Property(x => x.UpdatedAt)
            .HasColumnName("updated_at");


        builder.HasOne(x => x.User)
            .WithOne()
            .HasForeignKey<DoctorProfile>(x => x.UserId)
            .OnDelete(DeleteBehavior.Cascade);


        builder.HasIndex(x => x.UserId)
            .IsUnique();

        builder.HasIndex(x => x.LicenseNumber)
            .IsUnique();

        builder.HasIndex(x => x.Specialty);

        builder.HasIndex(x => x.IsCompleted);
    }
}