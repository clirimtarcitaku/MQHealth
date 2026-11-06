using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace MQHealth.Server.Infrastructure.Persistance.Migrations
{
    /// <inheritdoc />
    public partial class Add_Unique_Active_Assignment_And_Reading : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropIndex(
                name: "IX_patient_health_metrics_medical_device_id_measured_at_utc",
                table: "patient_health_metrics");

            migrationBuilder.DropIndex(
                name: "IX_care_assignment_doctor_profile_id_patient_profile_id_hospit~",
                table: "care_assignment");

            // Existing duplicates (QoS 1 redeliveries) would block the unique
            // index: keep the first stored copy of each reading.
            migrationBuilder.Sql("""
                DELETE FROM patient_health_metrics m
                USING patient_health_metrics d
                WHERE m.medical_device_id = d.medical_device_id
                  AND m.measured_at_utc = d.measured_at_utc
                  AND (m.created_at, m.id) > (d.created_at, d.id);
                """);

            // Keep only the oldest active assignment per doctor, patient and
            // hospital; end the others.
            migrationBuilder.Sql("""
                UPDATE care_assignment c
                SET status = 1, ended_at = now()
                WHERE c.status = 0
                  AND EXISTS (
                      SELECT 1 FROM care_assignment o
                      WHERE o.status = 0
                        AND o.doctor_profile_id = c.doctor_profile_id
                        AND o.patient_profile_id = c.patient_profile_id
                        AND o.hospital_id = c.hospital_id
                        AND (o.assigned_at, o.id) < (c.assigned_at, c.id));
                """);

            migrationBuilder.CreateIndex(
                name: "IX_patient_health_metrics_medical_device_id_measured_at_utc",
                table: "patient_health_metrics",
                columns: new[] { "medical_device_id", "measured_at_utc" },
                unique: true);

            migrationBuilder.CreateIndex(
                name: "ux_care_assignment_active",
                table: "care_assignment",
                columns: new[] { "doctor_profile_id", "patient_profile_id", "hospital_id" },
                unique: true,
                filter: "status = 0");
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropIndex(
                name: "IX_patient_health_metrics_medical_device_id_measured_at_utc",
                table: "patient_health_metrics");

            migrationBuilder.DropIndex(
                name: "ux_care_assignment_active",
                table: "care_assignment");

            migrationBuilder.CreateIndex(
                name: "IX_patient_health_metrics_medical_device_id_measured_at_utc",
                table: "patient_health_metrics",
                columns: new[] { "medical_device_id", "measured_at_utc" });

            migrationBuilder.CreateIndex(
                name: "IX_care_assignment_doctor_profile_id_patient_profile_id_hospit~",
                table: "care_assignment",
                columns: new[] { "doctor_profile_id", "patient_profile_id", "hospital_id" });
        }
    }
}
