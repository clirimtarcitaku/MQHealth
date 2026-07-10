using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using MQHealth.Server.Domain.Entities;

namespace MQHealth.Server.Infrastructure.Persistance.EntityConfigs;

public class UserHospitalMembershipConfig : IEntityTypeConfiguration<UserHospitalMembership>
{
    public void Configure(EntityTypeBuilder<UserHospitalMembership> builder)
    {
        builder.ToTable("user_hospital_membership");

        builder.HasKey(x => x.Id);

        builder.Property(x => x.Id).HasColumnName("id");
        builder.Property(x => x.UserId).HasColumnName("user_id");
        builder.Property(x => x.HospitalId).HasColumnName("hospital_id");
        builder.Property(x => x.Role).HasColumnName("role");
        builder.Property(x => x.Status).HasColumnName("status");
        builder.Property(x => x.IsPrimary).HasColumnName("is_primary");
        builder.Property(x => x.RequestedAt).HasColumnName("requested_at");
        builder.Property(x => x.ApprovedAt).HasColumnName("approved_at");
        builder.Property(x => x.ApprovedByUserId).HasColumnName("approved_by_user_id");

        builder.HasOne(x => x.User)
            .WithMany()
            .HasForeignKey(x => x.UserId)
            .OnDelete(DeleteBehavior.Restrict);

        builder.HasOne(x => x.Hospital)
            .WithMany(x => x.UserHospitalMemberships)
            .HasForeignKey(x => x.HospitalId)
            .OnDelete(DeleteBehavior.Restrict);

        builder.HasOne(x => x.ApprovedByUser)
            .WithMany()
            .HasForeignKey(x => x.ApprovedByUserId)
            .OnDelete(DeleteBehavior.Restrict);

        builder.HasIndex(x => new
        {
            x.UserId,
            x.HospitalId
        })
        .IsUnique();

        builder.HasIndex(x => new
        {
            x.HospitalId,
            x.Status
        });

        builder.HasIndex(x => new
        {
            x.HospitalId,
            x.Role
        });

        builder.HasIndex(x => x.UserId);

        builder.HasIndex(x => x.Status);

        builder.HasIndex(x => new
        {
            x.UserId,
            x.IsPrimary
        });
    }
}