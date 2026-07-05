using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using MQHealth.Server.Domain.Entities;

namespace MQHealth.Server.Infrastructure.Persistance.EntityConfigs;

public class HospitalConfigurationConfig : IEntityTypeConfiguration<HospitalConfiguration>
{
    public void Configure(EntityTypeBuilder<HospitalConfiguration> builder)
    {
        builder.ToTable("hospital_configuration");

        builder.HasKey(x => x.Id);

        builder.Property(x => x.Id).HasColumnName("id");
        builder.Property(x => x.HospitalId).HasColumnName("hospital_id");

        builder.Property(x => x.AllowSelfRegistration).HasColumnName("allow_self_registration");
        builder.Property(x => x.RequireAdminApproval).HasColumnName("require_admin_approval");
        builder.Property(x => x.IsPubliclyVisible).HasColumnName("is_publicly_visible");
        builder.Property(x => x.AllowPatientDoctorSelectionRequest).HasColumnName("allow_patient_doctor_selection_request");

        builder.Property(x => x.NumberOfRooms).HasColumnName("number_of_rooms");
        builder.Property(x => x.NumberOfFloors).HasColumnName("number_of_floors");
        builder.Property(x => x.BedCapacity).HasColumnName("bed_capacity");

        builder.Property(x => x.FacilityType).HasColumnName("facility_type").HasMaxLength(100);
        builder.Property(x => x.WebsiteUrl).HasColumnName("website_url").HasMaxLength(500);
        builder.Property(x => x.LogoUrl).HasColumnName("logo_url").HasMaxLength(500);
        builder.Property(x => x.PrimaryColor).HasColumnName("primary_color").HasMaxLength(20);
        builder.Property(x => x.SecondaryColor).HasColumnName("secondary_color").HasMaxLength(20);
        builder.Property(x => x.WorkingHours).HasColumnName("working_hours").HasMaxLength(200);
        builder.Property(x => x.EmergencyContactNumber).HasColumnName("emergency_contact_number").HasMaxLength(50);
        builder.Property(x => x.Description).HasColumnName("description").HasMaxLength(1000);
        builder.Property(x => x.TermsAndConditionsUrl).HasColumnName("terms_and_conditions_url").HasMaxLength(500);
        builder.Property(x => x.PrivacyPolicyUrl).HasColumnName("privacy_policy_url").HasMaxLength(500);

        builder.Property(x => x.CreatedAt).HasColumnName("created_at");
        builder.Property(x => x.UpdatedAt).HasColumnName("updated_at");

        builder.HasOne(x => x.Hospital)
            .WithOne(x => x.Configuration)
            .HasForeignKey<HospitalConfiguration>(x => x.HospitalId)
            .OnDelete(DeleteBehavior.Cascade);

        builder.HasIndex(x => x.HospitalId).IsUnique();
    }
}