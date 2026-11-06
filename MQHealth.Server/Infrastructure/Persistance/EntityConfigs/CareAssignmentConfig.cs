using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using MQHealth.Server.Domain.Entities;

namespace MQHealth.Server.Infrastructure.Persistance.EntityConfigs;

public class CareAssignmentConfig : IEntityTypeConfiguration<CareAssignment>
{
    public void Configure(EntityTypeBuilder<CareAssignment> builder)
    {
        builder.ToTable("care_assignment");

        builder.HasKey(x => x.Id);

        builder.Property(x => x.Id).HasColumnName("id");
        builder.Property(x => x.DoctorProfileId).HasColumnName("doctor_profile_id");
        builder.Property(x => x.PatientProfileId).HasColumnName("patient_profile_id");
        builder.Property(x => x.HospitalId).HasColumnName("hospital_id");
        builder.Property(x => x.Status).HasColumnName("status");
        builder.Property(x => x.AssignedAt).HasColumnName("assigned_at");
        builder.Property(x => x.EndedAt).HasColumnName("ended_at");
        builder.Property(x => x.AssignedByUserId).HasColumnName("assigned_by_user_id");

        builder.Property(x => x.Notes)
            .HasColumnName("notes")
            .HasMaxLength(1000);

        builder.HasOne(x => x.DoctorProfile)
            .WithMany(x => x.CareAssignments)
            .HasForeignKey(x => x.DoctorProfileId)
            .OnDelete(DeleteBehavior.Restrict);

        builder.HasOne(x => x.PatientProfile)
            .WithMany(x => x.CareAssignments)
            .HasForeignKey(x => x.PatientProfileId)
            .OnDelete(DeleteBehavior.Restrict);

        builder.HasOne(x => x.Hospital)
            .WithMany(x => x.CareAssignments)
            .HasForeignKey(x => x.HospitalId)
            .OnDelete(DeleteBehavior.Restrict);

        builder.HasOne(x => x.AssignedByUser)
            .WithMany()
            .HasForeignKey(x => x.AssignedByUserId)
            .OnDelete(DeleteBehavior.Restrict);

        // Doctor active patients
        builder.HasIndex(x => new
        {
            x.DoctorProfileId,
            x.Status
        });

        // Patient assigned doctors
        builder.HasIndex(x => new
        {
            x.PatientProfileId,
            x.Status
        });

        // Hospital assignments
        builder.HasIndex(x => new
        {
            x.HospitalId,
            x.Status
        });

        // Exact lookup of the active assignment, and at most one active
        // assignment per doctor, patient and hospital, even when two admins
        // assign at the same moment.
        builder.HasIndex(x => new
        {
            x.DoctorProfileId,
            x.PatientProfileId,
            x.HospitalId
        })
        .HasDatabaseName("ux_care_assignment_active")
        .HasFilter("status = 0")
        .IsUnique();
    }
}