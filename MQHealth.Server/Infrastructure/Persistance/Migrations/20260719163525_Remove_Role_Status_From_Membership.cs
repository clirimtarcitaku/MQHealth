using Microsoft.EntityFrameworkCore.Migrations;

namespace MQHealth.Server.Migrations
{
    public partial class Remove_Role_Status_From_Membership : Migration
    {
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropIndex(
                name: "IX_user_hospital_membership_hospital_id_role",
                table: "user_hospital_membership");

            migrationBuilder.DropIndex(
                name: "IX_user_hospital_membership_hospital_id_status",
                table: "user_hospital_membership");

            migrationBuilder.DropIndex(
                name: "IX_user_hospital_membership_status",
                table: "user_hospital_membership");

            migrationBuilder.DropIndex(
                name: "IX_user_hospital_membership_user_id_is_primary",
                table: "user_hospital_membership");

            migrationBuilder.DropColumn(
                name: "role",
                table: "user_hospital_membership");

            migrationBuilder.DropColumn(
                name: "status",
                table: "user_hospital_membership");

            migrationBuilder.CreateIndex(
                name: "IX_user_hospital_membership_hospital_id",
                table: "user_hospital_membership",
                column: "hospital_id");

            migrationBuilder.CreateIndex(
                name: "IX_user_hospital_membership_is_primary",
                table: "user_hospital_membership",
                column: "is_primary");
        }

        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropIndex(
                name: "IX_user_hospital_membership_hospital_id",
                table: "user_hospital_membership");

            migrationBuilder.DropIndex(
                name: "IX_user_hospital_membership_is_primary",
                table: "user_hospital_membership");

            migrationBuilder.AddColumn<int>(
                name: "role",
                table: "user_hospital_membership",
                type: "integer",
                nullable: false,
                defaultValue: 0);

            migrationBuilder.AddColumn<int>(
                name: "status",
                table: "user_hospital_membership",
                type: "integer",
                nullable: false,
                defaultValue: 0);

            migrationBuilder.CreateIndex(
                name: "IX_user_hospital_membership_hospital_id_role",
                table: "user_hospital_membership",
                columns: new[] { "hospital_id", "role" });

            migrationBuilder.CreateIndex(
                name: "IX_user_hospital_membership_hospital_id_status",
                table: "user_hospital_membership",
                columns: new[] { "hospital_id", "status" });

            migrationBuilder.CreateIndex(
                name: "IX_user_hospital_membership_status",
                table: "user_hospital_membership",
                column: "status");

            migrationBuilder.CreateIndex(
                name: "IX_user_hospital_membership_user_id_is_primary",
                table: "user_hospital_membership",
                columns: new[] { "user_id", "is_primary" });
        }
    }
}
