using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using MQHealth.Server.Domain.Entities;

namespace MQHealth.Server.Infrastructure.Persistance.EntityConfigs;

public class AuditLogConfig : IEntityTypeConfiguration<AuditLog>
{
    public void Configure(EntityTypeBuilder<AuditLog> builder)
    {
        builder.ToTable("audit_log");

        builder.HasKey(x => x.Id);

        builder.Property(x => x.Id).HasColumnName("id");
        builder.Property(x => x.UserId).HasColumnName("user_id");

        builder.Property(x => x.Action)
            .HasColumnName("action")
            .HasMaxLength(100)
            .IsRequired();

        builder.Property(x => x.TargetId).HasColumnName("target_id");
        builder.Property(x => x.Succeeded).HasColumnName("succeeded");
        builder.Property(x => x.StatusCode).HasColumnName("status_code");
        builder.Property(x => x.OccurredAt).HasColumnName("occurred_at");

        // Who did what, and what happened to one record.
        builder.HasIndex(x => new { x.UserId, x.OccurredAt });
        builder.HasIndex(x => new { x.TargetId, x.OccurredAt });
        builder.HasIndex(x => x.OccurredAt);
    }
}
