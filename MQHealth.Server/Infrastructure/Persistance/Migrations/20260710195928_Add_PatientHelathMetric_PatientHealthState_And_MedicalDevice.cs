using System;
using Microsoft.EntityFrameworkCore.Migrations;


namespace MQHealth.Server.Migrations
{
    public partial class Add_PatientHelathMetric_PatientHealthState_And_MedicalDevice : Migration
    {
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropIndex(
                name: "IX_user_hospital_membership_hospital_id",
                table: "user_hospital_membership");

            migrationBuilder.DropIndex(
                name: "IX_user_hospital_membership_is_primary",
                table: "user_hospital_membership");

            migrationBuilder.DropIndex(
                name: "IX_user_hospital_membership_role",
                table: "user_hospital_membership");

            migrationBuilder.DropIndex(
                name: "IX_user_hospital_membership_user_id_hospital_id_role",
                table: "user_hospital_membership");

            migrationBuilder.DropIndex(
                name: "IX_room_is_active",
                table: "room");

            migrationBuilder.DropIndex(
                name: "IX_doctor_profile_license_number",
                table: "doctor_profile");

            migrationBuilder.DropIndex(
                name: "IX_care_assignment_hospital_id",
                table: "care_assignment");

            migrationBuilder.DropIndex(
                name: "IX_care_assignment_patient_profile_id",
                table: "care_assignment");

            migrationBuilder.DropIndex(
                name: "IX_care_assignment_status",
                table: "care_assignment");

            migrationBuilder.CreateTable(
                name: "medical_device",
                columns: table => new
                {
                    id = table.Column<Guid>(type: "uuid", nullable: false),
                    hospital_id = table.Column<Guid>(type: "uuid", nullable: false),
                    patient_profile_id = table.Column<Guid>(type: "uuid", nullable: true),
                    device_identifier = table.Column<string>(type: "character varying(150)", maxLength: 150, nullable: false),
                    name = table.Column<string>(type: "character varying(150)", maxLength: 150, nullable: true),
                    device_type = table.Column<int>(type: "integer", maxLength: 100, nullable: false),
                    is_active = table.Column<bool>(type: "boolean", nullable: false),
                    created_at = table.Column<DateTime>(type: "timestamp with time zone", nullable: false),
                    updated_at = table.Column<DateTime>(type: "timestamp with time zone", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_medical_device", x => x.id);
                    table.ForeignKey(
                        name: "FK_medical_device_hospital_hospital_id",
                        column: x => x.hospital_id,
                        principalTable: "hospital",
                        principalColumn: "id",
                        onDelete: ReferentialAction.Restrict);
                    table.ForeignKey(
                        name: "FK_medical_device_patient_profile_patient_profile_id",
                        column: x => x.patient_profile_id,
                        principalTable: "patient_profile",
                        principalColumn: "id",
                        onDelete: ReferentialAction.Restrict);
                });

            migrationBuilder.CreateTable(
                name: "patient_health_metrics",
                columns: table => new
                {
                    id = table.Column<Guid>(type: "uuid", nullable: false),
                    medical_device_id = table.Column<Guid>(type: "uuid", nullable: false),
                    hospital_id = table.Column<Guid>(type: "uuid", nullable: false),
                    patient_profile_id = table.Column<Guid>(type: "uuid", nullable: false),
                    measured_at_utc = table.Column<DateTime>(type: "timestamp with time zone", nullable: false),
                    heart_rate_bpm = table.Column<int>(type: "integer", nullable: true),
                    body_temperature_celsius = table.Column<decimal>(type: "numeric(5,2)", precision: 5, scale: 2, nullable: true),
                    source_topic = table.Column<string>(type: "character varying(500)", maxLength: 500, nullable: true),
                    raw_payload = table.Column<string>(type: "jsonb", nullable: true),
                    created_at = table.Column<DateTime>(type: "timestamp with time zone", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_patient_health_metrics", x => x.id);
                    table.ForeignKey(
                        name: "FK_patient_health_metrics_hospital_hospital_id",
                        column: x => x.hospital_id,
                        principalTable: "hospital",
                        principalColumn: "id",
                        onDelete: ReferentialAction.Restrict);
                    table.ForeignKey(
                        name: "FK_patient_health_metrics_medical_device_medical_device_id",
                        column: x => x.medical_device_id,
                        principalTable: "medical_device",
                        principalColumn: "id",
                        onDelete: ReferentialAction.Restrict);
                    table.ForeignKey(
                        name: "FK_patient_health_metrics_patient_profile_patient_profile_id",
                        column: x => x.patient_profile_id,
                        principalTable: "patient_profile",
                        principalColumn: "id",
                        onDelete: ReferentialAction.Restrict);
                });

            migrationBuilder.CreateTable(
                name: "patient_health_state",
                columns: table => new
                {
                    id = table.Column<Guid>(type: "uuid", nullable: false),
                    patient_profile_id = table.Column<Guid>(type: "uuid", nullable: false),
                    hospital_id = table.Column<Guid>(type: "uuid", nullable: false),
                    medical_device_id = table.Column<Guid>(type: "uuid", nullable: false),
                    heart_rate_bpm = table.Column<int>(type: "integer", nullable: true),
                    body_temperature_celsius = table.Column<decimal>(type: "numeric(5,2)", precision: 5, scale: 2, nullable: true),
                    measured_at_utc = table.Column<DateTime>(type: "timestamp with time zone", nullable: false),
                    created_at = table.Column<DateTime>(type: "timestamp with time zone", nullable: false),
                    updated_at = table.Column<DateTime>(type: "timestamp with time zone", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_patient_health_state", x => x.id);
                    table.ForeignKey(
                        name: "FK_patient_health_state_hospital_hospital_id",
                        column: x => x.hospital_id,
                        principalTable: "hospital",
                        principalColumn: "id",
                        onDelete: ReferentialAction.Restrict);
                    table.ForeignKey(
                        name: "FK_patient_health_state_medical_device_medical_device_id",
                        column: x => x.medical_device_id,
                        principalTable: "medical_device",
                        principalColumn: "id",
                        onDelete: ReferentialAction.Restrict);
                    table.ForeignKey(
                        name: "FK_patient_health_state_patient_profile_patient_profile_id",
                        column: x => x.patient_profile_id,
                        principalTable: "patient_profile",
                        principalColumn: "id",
                        onDelete: ReferentialAction.Restrict);
                });

            migrationBuilder.CreateIndex(
                name: "IX_users_created_at",
                table: "users",
                column: "created_at");

            migrationBuilder.CreateIndex(
                name: "IX_users_role",
                table: "users",
                column: "role");

            migrationBuilder.CreateIndex(
                name: "IX_users_role_status",
                table: "users",
                columns: new[] { "role", "status" });

            migrationBuilder.CreateIndex(
                name: "IX_user_hospital_membership_hospital_id_role",
                table: "user_hospital_membership",
                columns: new[] { "hospital_id", "role" });

            migrationBuilder.CreateIndex(
                name: "IX_user_hospital_membership_hospital_id_status",
                table: "user_hospital_membership",
                columns: new[] { "hospital_id", "status" });

            migrationBuilder.CreateIndex(
                name: "IX_user_hospital_membership_user_id",
                table: "user_hospital_membership",
                column: "user_id");

            migrationBuilder.CreateIndex(
                name: "IX_user_hospital_membership_user_id_hospital_id",
                table: "user_hospital_membership",
                columns: new[] { "user_id", "hospital_id" },
                unique: true);

            migrationBuilder.CreateIndex(
                name: "IX_user_hospital_membership_user_id_is_primary",
                table: "user_hospital_membership",
                columns: new[] { "user_id", "is_primary" });

            migrationBuilder.CreateIndex(
                name: "IX_room_hospital_id",
                table: "room",
                column: "hospital_id");

            migrationBuilder.CreateIndex(
                name: "IX_room_hospital_id_department",
                table: "room",
                columns: new[] { "hospital_id", "department" });

            migrationBuilder.CreateIndex(
                name: "IX_room_hospital_id_floor_number",
                table: "room",
                columns: new[] { "hospital_id", "floor_number" });

            migrationBuilder.CreateIndex(
                name: "IX_room_hospital_id_is_active",
                table: "room",
                columns: new[] { "hospital_id", "is_active" });

            migrationBuilder.CreateIndex(
                name: "IX_patient_profile_is_completed",
                table: "patient_profile",
                column: "is_completed");

            migrationBuilder.CreateIndex(
                name: "IX_hospital_city_is_active",
                table: "hospital",
                columns: new[] { "city", "is_active" });

            migrationBuilder.CreateIndex(
                name: "IX_hospital_country_is_active",
                table: "hospital",
                columns: new[] { "country", "is_active" });

            migrationBuilder.CreateIndex(
                name: "IX_doctor_profile_is_completed",
                table: "doctor_profile",
                column: "is_completed");

            migrationBuilder.CreateIndex(
                name: "IX_doctor_profile_license_number",
                table: "doctor_profile",
                column: "license_number",
                unique: true);

            migrationBuilder.CreateIndex(
                name: "IX_doctor_profile_specialty",
                table: "doctor_profile",
                column: "specialty");

            migrationBuilder.CreateIndex(
                name: "IX_care_assignment_doctor_profile_id_status",
                table: "care_assignment",
                columns: new[] { "doctor_profile_id", "status" });

            migrationBuilder.CreateIndex(
                name: "IX_care_assignment_hospital_id_status",
                table: "care_assignment",
                columns: new[] { "hospital_id", "status" });

            migrationBuilder.CreateIndex(
                name: "IX_care_assignment_patient_profile_id_status",
                table: "care_assignment",
                columns: new[] { "patient_profile_id", "status" });

            migrationBuilder.CreateIndex(
                name: "IX_medical_device_created_at",
                table: "medical_device",
                column: "created_at");

            migrationBuilder.CreateIndex(
                name: "IX_medical_device_device_identifier",
                table: "medical_device",
                column: "device_identifier",
                unique: true);

            migrationBuilder.CreateIndex(
                name: "IX_medical_device_device_identifier_patient_profile_id",
                table: "medical_device",
                columns: new[] { "device_identifier", "patient_profile_id" });

            migrationBuilder.CreateIndex(
                name: "IX_medical_device_device_type",
                table: "medical_device",
                column: "device_type");

            migrationBuilder.CreateIndex(
                name: "IX_medical_device_hospital_id",
                table: "medical_device",
                column: "hospital_id");

            migrationBuilder.CreateIndex(
                name: "IX_medical_device_hospital_id_device_identifier",
                table: "medical_device",
                columns: new[] { "hospital_id", "device_identifier" });

            migrationBuilder.CreateIndex(
                name: "IX_medical_device_hospital_id_is_active",
                table: "medical_device",
                columns: new[] { "hospital_id", "is_active" });

            migrationBuilder.CreateIndex(
                name: "IX_medical_device_hospital_id_is_active_patient_profile_id",
                table: "medical_device",
                columns: new[] { "hospital_id", "is_active", "patient_profile_id" });

            migrationBuilder.CreateIndex(
                name: "IX_medical_device_hospital_id_patient_profile_id",
                table: "medical_device",
                columns: new[] { "hospital_id", "patient_profile_id" });

            migrationBuilder.CreateIndex(
                name: "IX_medical_device_is_active",
                table: "medical_device",
                column: "is_active");

            migrationBuilder.CreateIndex(
                name: "IX_medical_device_patient_profile_id",
                table: "medical_device",
                column: "patient_profile_id");

            migrationBuilder.CreateIndex(
                name: "IX_medical_device_patient_profile_id_is_active",
                table: "medical_device",
                columns: new[] { "patient_profile_id", "is_active" });

            migrationBuilder.CreateIndex(
                name: "IX_patient_health_metrics_hospital_id_measured_at_utc",
                table: "patient_health_metrics",
                columns: new[] { "hospital_id", "measured_at_utc" });

            migrationBuilder.CreateIndex(
                name: "IX_patient_health_metrics_hospital_id_medical_device_id_measur~",
                table: "patient_health_metrics",
                columns: new[] { "hospital_id", "medical_device_id", "measured_at_utc" });

            migrationBuilder.CreateIndex(
                name: "IX_patient_health_metrics_hospital_id_patient_profile_id_measu~",
                table: "patient_health_metrics",
                columns: new[] { "hospital_id", "patient_profile_id", "measured_at_utc" });

            migrationBuilder.CreateIndex(
                name: "IX_patient_health_metrics_medical_device_id_measured_at_utc",
                table: "patient_health_metrics",
                columns: new[] { "medical_device_id", "measured_at_utc" });

            migrationBuilder.CreateIndex(
                name: "IX_patient_health_metrics_patient_profile_id_measured_at_utc",
                table: "patient_health_metrics",
                columns: new[] { "patient_profile_id", "measured_at_utc" });

            migrationBuilder.CreateIndex(
                name: "IX_patient_health_metrics_patient_profile_id_medical_device_id~",
                table: "patient_health_metrics",
                columns: new[] { "patient_profile_id", "medical_device_id", "measured_at_utc" });

            migrationBuilder.CreateIndex(
                name: "IX_patient_health_state_hospital_id",
                table: "patient_health_state",
                column: "hospital_id");

            migrationBuilder.CreateIndex(
                name: "IX_patient_health_state_hospital_id_measured_at_utc",
                table: "patient_health_state",
                columns: new[] { "hospital_id", "measured_at_utc" });

            migrationBuilder.CreateIndex(
                name: "IX_patient_health_state_hospital_id_medical_device_id",
                table: "patient_health_state",
                columns: new[] { "hospital_id", "medical_device_id" });

            migrationBuilder.CreateIndex(
                name: "IX_patient_health_state_hospital_id_patient_profile_id",
                table: "patient_health_state",
                columns: new[] { "hospital_id", "patient_profile_id" });

            migrationBuilder.CreateIndex(
                name: "IX_patient_health_state_medical_device_id",
                table: "patient_health_state",
                column: "medical_device_id");

            migrationBuilder.CreateIndex(
                name: "IX_patient_health_state_patient_profile_id_medical_device_id",
                table: "patient_health_state",
                columns: new[] { "patient_profile_id", "medical_device_id" },
                unique: true);
        }

        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropTable(
                name: "patient_health_metrics");

            migrationBuilder.DropTable(
                name: "patient_health_state");

            migrationBuilder.DropTable(
                name: "medical_device");

            migrationBuilder.DropIndex(
                name: "IX_users_created_at",
                table: "users");

            migrationBuilder.DropIndex(
                name: "IX_users_role",
                table: "users");

            migrationBuilder.DropIndex(
                name: "IX_users_role_status",
                table: "users");

            migrationBuilder.DropIndex(
                name: "IX_user_hospital_membership_hospital_id_role",
                table: "user_hospital_membership");

            migrationBuilder.DropIndex(
                name: "IX_user_hospital_membership_hospital_id_status",
                table: "user_hospital_membership");

            migrationBuilder.DropIndex(
                name: "IX_user_hospital_membership_user_id",
                table: "user_hospital_membership");

            migrationBuilder.DropIndex(
                name: "IX_user_hospital_membership_user_id_hospital_id",
                table: "user_hospital_membership");

            migrationBuilder.DropIndex(
                name: "IX_user_hospital_membership_user_id_is_primary",
                table: "user_hospital_membership");

            migrationBuilder.DropIndex(
                name: "IX_room_hospital_id",
                table: "room");

            migrationBuilder.DropIndex(
                name: "IX_room_hospital_id_department",
                table: "room");

            migrationBuilder.DropIndex(
                name: "IX_room_hospital_id_floor_number",
                table: "room");

            migrationBuilder.DropIndex(
                name: "IX_room_hospital_id_is_active",
                table: "room");

            migrationBuilder.DropIndex(
                name: "IX_patient_profile_is_completed",
                table: "patient_profile");

            migrationBuilder.DropIndex(
                name: "IX_hospital_city_is_active",
                table: "hospital");

            migrationBuilder.DropIndex(
                name: "IX_hospital_country_is_active",
                table: "hospital");

            migrationBuilder.DropIndex(
                name: "IX_doctor_profile_is_completed",
                table: "doctor_profile");

            migrationBuilder.DropIndex(
                name: "IX_doctor_profile_license_number",
                table: "doctor_profile");

            migrationBuilder.DropIndex(
                name: "IX_doctor_profile_specialty",
                table: "doctor_profile");

            migrationBuilder.DropIndex(
                name: "IX_care_assignment_doctor_profile_id_status",
                table: "care_assignment");

            migrationBuilder.DropIndex(
                name: "IX_care_assignment_hospital_id_status",
                table: "care_assignment");

            migrationBuilder.DropIndex(
                name: "IX_care_assignment_patient_profile_id_status",
                table: "care_assignment");

            migrationBuilder.CreateIndex(
                name: "IX_user_hospital_membership_hospital_id",
                table: "user_hospital_membership",
                column: "hospital_id");

            migrationBuilder.CreateIndex(
                name: "IX_user_hospital_membership_is_primary",
                table: "user_hospital_membership",
                column: "is_primary");

            migrationBuilder.CreateIndex(
                name: "IX_user_hospital_membership_role",
                table: "user_hospital_membership",
                column: "role");

            migrationBuilder.CreateIndex(
                name: "IX_user_hospital_membership_user_id_hospital_id_role",
                table: "user_hospital_membership",
                columns: new[] { "user_id", "hospital_id", "role" },
                unique: true);

            migrationBuilder.CreateIndex(
                name: "IX_room_is_active",
                table: "room",
                column: "is_active");

            migrationBuilder.CreateIndex(
                name: "IX_doctor_profile_license_number",
                table: "doctor_profile",
                column: "license_number");

            migrationBuilder.CreateIndex(
                name: "IX_care_assignment_hospital_id",
                table: "care_assignment",
                column: "hospital_id");

            migrationBuilder.CreateIndex(
                name: "IX_care_assignment_patient_profile_id",
                table: "care_assignment",
                column: "patient_profile_id");

            migrationBuilder.CreateIndex(
                name: "IX_care_assignment_status",
                table: "care_assignment",
                column: "status");
        }
    }
}
