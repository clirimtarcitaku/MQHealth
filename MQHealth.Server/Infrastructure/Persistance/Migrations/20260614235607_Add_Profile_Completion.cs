using Microsoft.EntityFrameworkCore.Migrations;


namespace MQHealth.Server.Migrations
{
    public partial class Add_Profile_Completion : Migration
    {
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<bool>(
                name: "is_completed",
                table: "patient_profile",
                type: "boolean",
                nullable: false,
                defaultValue: false);

            migrationBuilder.AddColumn<bool>(
                name: "is_completed",
                table: "doctor_profile",
                type: "boolean",
                nullable: false,
                defaultValue: false);
        }

        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropColumn(
                name: "is_completed",
                table: "patient_profile");

            migrationBuilder.DropColumn(
                name: "is_completed",
                table: "doctor_profile");
        }
    }
}
