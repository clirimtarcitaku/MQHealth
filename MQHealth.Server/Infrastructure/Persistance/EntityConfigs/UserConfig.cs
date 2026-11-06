using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using MQHealth.Server.Domain.Entities;

namespace MQHealth.Server.Infrastructure.Persistance.EntityConfigs;

public class UserConfig : IEntityTypeConfiguration<User>
{
    public void Configure(EntityTypeBuilder<User> builder)
    {
        builder.ToTable("users");

        builder.HasKey(x => x.Id);

        builder.Property(x => x.Id)
            .HasColumnName("id");

        builder.Property(x => x.UserName)
            .HasColumnName("user_name");

        builder.Property(x => x.NormalizedUserName)
            .HasColumnName("normalized_user_name");

        builder.Property(x => x.Email)
            .HasColumnName("email");

        builder.Property(x => x.NormalizedEmail)
            .HasColumnName("normalized_email");

        builder.Property(x => x.EmailConfirmed)
            .HasColumnName("email_confirmed");

        builder.Property(x => x.PasswordHash)
            .HasColumnName("password_hash");

        builder.Property(x => x.SecurityStamp)
            .HasColumnName("security_stamp");

        builder.Property(x => x.ConcurrencyStamp)
            .HasColumnName("concurrency_stamp");

        builder.Property(x => x.PhoneNumber)
            .HasColumnName("phone_number");

        builder.Property(x => x.PhoneNumberConfirmed)
            .HasColumnName("phone_number_confirmed");

        builder.Property(x => x.TwoFactorEnabled)
            .HasColumnName("two_factor_enabled");

        builder.Property(x => x.LockoutEnd)
            .HasColumnName("lockout_end");

        builder.Property(x => x.LockoutEnabled)
            .HasColumnName("lockout_enabled");

        builder.Property(x => x.AccessFailedCount)
            .HasColumnName("access_failed_count");

        builder.Property(x => x.FirstName)
            .HasColumnName("first_name")
            .HasMaxLength(150)
            .IsRequired();

        builder.Property(x => x.LastName)
            .HasColumnName("last_name")
            .HasMaxLength(150)
            .IsRequired();

        builder.Property(x => x.HomeAddress)
            .HasColumnName("home_address")
            .HasMaxLength(250);

        builder.Property(x => x.Role)
            .HasColumnName("role");

        builder.Property(x => x.Status)
            .HasColumnName("status");

        builder.Property(x => x.MustChangePassword)
            .HasColumnName("must_change_password")
            .HasDefaultValue(false);

        builder.Property(x => x.ProfilePictureUrl)
            .HasColumnName("profile_picture_url")
            .HasMaxLength(500);

        builder.Property(x => x.ProfilePictureFileName)
            .HasColumnName("profile_picture_file_name")
            .HasMaxLength(255);

        builder.Property(x => x.CreatedAt)
            .HasColumnName("created_at");

        builder.Property(x => x.UpdatedAt)
            .HasColumnName("updated_at");

        builder.HasIndex(x => x.Email)
            .IsUnique();

        builder.HasIndex(x => x.Status);

        builder.HasIndex(x => x.Role);

        builder.HasIndex(x => new
        {
            x.Role,
            x.Status
        });

        builder.HasIndex(x => x.CreatedAt);
    }
}