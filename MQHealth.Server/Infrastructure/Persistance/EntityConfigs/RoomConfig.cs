using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using MQHealth.Server.Domain.Entities;

namespace MQHealth.Server.Infrastructure.Persistance.EntityConfigs;

public class RoomConfig : IEntityTypeConfiguration<Room>
{
    public void Configure(EntityTypeBuilder<Room> builder)
    {
        builder.ToTable("room");

        builder.HasKey(x => x.Id);

        builder.Property(x => x.Id).HasColumnName("id");
        builder.Property(x => x.HospitalId).HasColumnName("hospital_id");
        builder.Property(x => x.PatientProfileId).HasColumnName("patient_profile_id");

        builder.Property(x => x.RoomNumber)
            .HasColumnName("room_number")
            .HasMaxLength(50)
            .IsRequired();

        builder.Property(x => x.FloorNumber)
            .HasColumnName("floor_number");

        builder.Property(x => x.Department)
            .HasColumnName("department")
            .HasMaxLength(150);

        builder.Property(x => x.RoomType)
            .HasColumnName("room_type")
            .HasMaxLength(100);

        builder.Property(x => x.Capacity)
            .HasColumnName("capacity");

        builder.Property(x => x.IsActive)
            .HasColumnName("is_active");

        builder.Property(x => x.CreatedAt)
            .HasColumnName("created_at");

        builder.Property(x => x.UpdatedAt)
            .HasColumnName("updated_at");


        builder.HasOne(x => x.Hospital)
            .WithMany(x => x.Rooms)
            .HasForeignKey(x => x.HospitalId)
            .OnDelete(DeleteBehavior.Restrict);

        builder.HasOne(x => x.PatientProfile)
            .WithMany(x => x.Rooms)
            .HasForeignKey(x => x.PatientProfileId)
            .OnDelete(DeleteBehavior.SetNull);


        builder.HasIndex(x => new
        {
            x.HospitalId,
            x.RoomNumber
        })
        .IsUnique();

        builder.HasIndex(x => x.HospitalId);

        builder.HasIndex(x => x.PatientProfileId);

        builder.HasIndex(x => new
        {
            x.HospitalId,
            x.IsActive
        });

        builder.HasIndex(x => new
        {
            x.HospitalId,
            x.Department
        });

        builder.HasIndex(x => new
        {
            x.HospitalId,
            x.FloorNumber
        });
    }
}