using Microsoft.EntityFrameworkCore.Migrations;


namespace MQHealth.Server.Migrations
{
    public partial class Add_Hospital_Name_Index : Migration
    {
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.CreateIndex(
                name: "IX_hospital_name",
                table: "hospital",
                column: "name");
        }

        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropIndex(
                name: "IX_hospital_name",
                table: "hospital");
        }
    }
}
