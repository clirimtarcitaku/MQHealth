using System;
using Microsoft.EntityFrameworkCore.Migrations;


namespace MQHealth.Server.Migrations
{
    public partial class Add_Hospital_Care_Domain : Migration
    {
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.CreateTable(
                name: "doctor_profile",
                columns: table => new
                {
                    id = table.Column<Guid>(type: "uuid", nullable: false),
                    user_id = table.Column<Guid>(type: "uuid", nullable: false),
                    specialty = table.Column<string>(type: "character varying(150)", maxLength: 150, nullable: true),
                    license_number = table.Column<string>(type: "character varying(100)", maxLength: 100, nullable: true),
                    biography = table.Column<string>(type: "character varying(1000)", maxLength: 1000, nullable: true),
                    created_at = table.Column<DateTime>(type: "timestamp with time zone", nullable: false),
                    updated_at = table.Column<DateTime>(type: "timestamp with time zone", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_doctor_profile", x => x.id);
                    table.ForeignKey(
                        name: "FK_doctor_profile_users_user_id",
                        column: x => x.user_id,
                        principalTable: "users",
                        principalColumn: "id",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.CreateTable(
                name: "hospital",
                columns: table => new
                {
                    id = table.Column<Guid>(type: "uuid", nullable: false),
                    name = table.Column<string>(type: "character varying(200)", maxLength: 200, nullable: false),
                    code = table.Column<string>(type: "character varying(50)", maxLength: 50, nullable: false),
                    address = table.Column<string>(type: "character varying(250)", maxLength: 250, nullable: true),
                    city = table.Column<string>(type: "character varying(100)", maxLength: 100, nullable: true),
                    country = table.Column<string>(type: "character varying(100)", maxLength: 100, nullable: true),
                    phone_number = table.Column<string>(type: "character varying(50)", maxLength: 50, nullable: true),
                    email = table.Column<string>(type: "character varying(150)", maxLength: 150, nullable: true),
                    is_active = table.Column<bool>(type: "boolean", nullable: false),
                    created_at = table.Column<DateTime>(type: "timestamp with time zone", nullable: false),
                    updated_at = table.Column<DateTime>(type: "timestamp with time zone", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_hospital", x => x.id);
                });

            migrationBuilder.CreateTable(
                name: "patient_profile",
                columns: table => new
                {
                    id = table.Column<Guid>(type: "uuid", nullable: false),
                    user_id = table.Column<Guid>(type: "uuid", nullable: false),
                    mrn = table.Column<string>(type: "character varying(100)", maxLength: 100, nullable: true),
                    csn = table.Column<string>(type: "character varying(100)", maxLength: 100, nullable: true),
                    date_of_birth = table.Column<DateTime>(type: "timestamp with time zone", nullable: true),
                    gender = table.Column<int>(type: "integer", nullable: true),
                    emergency_contact_name = table.Column<string>(type: "character varying(150)", maxLength: 150, nullable: true),
                    emergency_contact_phone = table.Column<string>(type: "character varying(50)", maxLength: 50, nullable: true),
                    created_at = table.Column<DateTime>(type: "timestamp with time zone", nullable: false),
                    updated_at = table.Column<DateTime>(type: "timestamp with time zone", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_patient_profile", x => x.id);
                    table.ForeignKey(
                        name: "FK_patient_profile_users_user_id",
                        column: x => x.user_id,
                        principalTable: "users",
                        principalColumn: "id",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.CreateTable(
                name: "hospital_configuration",
                columns: table => new
                {
                    id = table.Column<Guid>(type: "uuid", nullable: false),
                    hospital_id = table.Column<Guid>(type: "uuid", nullable: false),
                    allow_self_registration = table.Column<bool>(type: "boolean", nullable: false),
                    require_admin_approval = table.Column<bool>(type: "boolean", nullable: false),
                    is_publicly_visible = table.Column<bool>(type: "boolean", nullable: false),
                    allow_patient_doctor_selection_request = table.Column<bool>(type: "boolean", nullable: false),
                    number_of_rooms = table.Column<int>(type: "integer", nullable: false),
                    number_of_floors = table.Column<int>(type: "integer", nullable: false),
                    bed_capacity = table.Column<int>(type: "integer", nullable: false),
                    facility_type = table.Column<string>(type: "character varying(100)", maxLength: 100, nullable: true),
                    website_url = table.Column<string>(type: "character varying(500)", maxLength: 500, nullable: true),
                    logo_url = table.Column<string>(type: "character varying(500)", maxLength: 500, nullable: true),
                    primary_color = table.Column<string>(type: "character varying(20)", maxLength: 20, nullable: true),
                    secondary_color = table.Column<string>(type: "character varying(20)", maxLength: 20, nullable: true),
                    working_hours = table.Column<string>(type: "character varying(200)", maxLength: 200, nullable: true),
                    emergency_contact_number = table.Column<string>(type: "character varying(50)", maxLength: 50, nullable: true),
                    description = table.Column<string>(type: "character varying(1000)", maxLength: 1000, nullable: true),
                    terms_and_conditions_url = table.Column<string>(type: "character varying(500)", maxLength: 500, nullable: true),
                    privacy_policy_url = table.Column<string>(type: "character varying(500)", maxLength: 500, nullable: true),
                    created_at = table.Column<DateTime>(type: "timestamp with time zone", nullable: false),
                    updated_at = table.Column<DateTime>(type: "timestamp with time zone", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_hospital_configuration", x => x.id);
                    table.ForeignKey(
                        name: "FK_hospital_configuration_hospital_hospital_id",
                        column: x => x.hospital_id,
                        principalTable: "hospital",
                        principalColumn: "id",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.CreateTable(
                name: "user_hospital_membership",
                columns: table => new
                {
                    id = table.Column<Guid>(type: "uuid", nullable: false),
                    user_id = table.Column<Guid>(type: "uuid", nullable: false),
                    hospital_id = table.Column<Guid>(type: "uuid", nullable: false),
                    role = table.Column<int>(type: "integer", nullable: false),
                    status = table.Column<int>(type: "integer", nullable: false),
                    is_primary = table.Column<bool>(type: "boolean", nullable: false),
                    requested_at = table.Column<DateTime>(type: "timestamp with time zone", nullable: false),
                    approved_at = table.Column<DateTime>(type: "timestamp with time zone", nullable: true),
                    approved_by_user_id = table.Column<Guid>(type: "uuid", nullable: true)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_user_hospital_membership", x => x.id);
                    table.ForeignKey(
                        name: "FK_user_hospital_membership_hospital_hospital_id",
                        column: x => x.hospital_id,
                        principalTable: "hospital",
                        principalColumn: "id",
                        onDelete: ReferentialAction.Restrict);
                    table.ForeignKey(
                        name: "FK_user_hospital_membership_users_approved_by_user_id",
                        column: x => x.approved_by_user_id,
                        principalTable: "users",
                        principalColumn: "id",
                        onDelete: ReferentialAction.Restrict);
                    table.ForeignKey(
                        name: "FK_user_hospital_membership_users_user_id",
                        column: x => x.user_id,
                        principalTable: "users",
                        principalColumn: "id",
                        onDelete: ReferentialAction.Restrict);
                });

            migrationBuilder.CreateTable(
                name: "care_assignment",
                columns: table => new
                {
                    id = table.Column<Guid>(type: "uuid", nullable: false),
                    doctor_profile_id = table.Column<Guid>(type: "uuid", nullable: false),
                    patient_profile_id = table.Column<Guid>(type: "uuid", nullable: false),
                    hospital_id = table.Column<Guid>(type: "uuid", nullable: false),
                    status = table.Column<int>(type: "integer", nullable: false),
                    assigned_at = table.Column<DateTime>(type: "timestamp with time zone", nullable: false),
                    ended_at = table.Column<DateTime>(type: "timestamp with time zone", nullable: true),
                    assigned_by_user_id = table.Column<Guid>(type: "uuid", nullable: true),
                    notes = table.Column<string>(type: "character varying(1000)", maxLength: 1000, nullable: true)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_care_assignment", x => x.id);
                    table.ForeignKey(
                        name: "FK_care_assignment_doctor_profile_doctor_profile_id",
                        column: x => x.doctor_profile_id,
                        principalTable: "doctor_profile",
                        principalColumn: "id",
                        onDelete: ReferentialAction.Restrict);
                    table.ForeignKey(
                        name: "FK_care_assignment_hospital_hospital_id",
                        column: x => x.hospital_id,
                        principalTable: "hospital",
                        principalColumn: "id",
                        onDelete: ReferentialAction.Restrict);
                    table.ForeignKey(
                        name: "FK_care_assignment_patient_profile_patient_profile_id",
                        column: x => x.patient_profile_id,
                        principalTable: "patient_profile",
                        principalColumn: "id",
                        onDelete: ReferentialAction.Restrict);
                    table.ForeignKey(
                        name: "FK_care_assignment_users_assigned_by_user_id",
                        column: x => x.assigned_by_user_id,
                        principalTable: "users",
                        principalColumn: "id",
                        onDelete: ReferentialAction.Restrict);
                });

            migrationBuilder.CreateTable(
                name: "room",
                columns: table => new
                {
                    id = table.Column<Guid>(type: "uuid", nullable: false),
                    hospital_id = table.Column<Guid>(type: "uuid", nullable: false),
                    patient_profile_id = table.Column<Guid>(type: "uuid", nullable: true),
                    room_number = table.Column<string>(type: "character varying(50)", maxLength: 50, nullable: false),
                    floor_number = table.Column<int>(type: "integer", nullable: true),
                    department = table.Column<string>(type: "character varying(150)", maxLength: 150, nullable: true),
                    room_type = table.Column<string>(type: "character varying(100)", maxLength: 100, nullable: true),
                    capacity = table.Column<int>(type: "integer", nullable: false),
                    is_active = table.Column<bool>(type: "boolean", nullable: false),
                    created_at = table.Column<DateTime>(type: "timestamp with time zone", nullable: false),
                    updated_at = table.Column<DateTime>(type: "timestamp with time zone", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_room", x => x.id);
                    table.ForeignKey(
                        name: "FK_room_hospital_hospital_id",
                        column: x => x.hospital_id,
                        principalTable: "hospital",
                        principalColumn: "id",
                        onDelete: ReferentialAction.Restrict);
                    table.ForeignKey(
                        name: "FK_room_patient_profile_patient_profile_id",
                        column: x => x.patient_profile_id,
                        principalTable: "patient_profile",
                        principalColumn: "id",
                        onDelete: ReferentialAction.SetNull);
                });

            migrationBuilder.CreateIndex(
                name: "IX_care_assignment_assigned_by_user_id",
                table: "care_assignment",
                column: "assigned_by_user_id");

            migrationBuilder.CreateIndex(
                name: "IX_care_assignment_doctor_profile_id_patient_profile_id_hospit~",
                table: "care_assignment",
                columns: new[] { "doctor_profile_id", "patient_profile_id", "hospital_id" });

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

            migrationBuilder.CreateIndex(
                name: "IX_doctor_profile_license_number",
                table: "doctor_profile",
                column: "license_number");

            migrationBuilder.CreateIndex(
                name: "IX_doctor_profile_user_id",
                table: "doctor_profile",
                column: "user_id",
                unique: true);

            migrationBuilder.CreateIndex(
                name: "IX_hospital_code",
                table: "hospital",
                column: "code",
                unique: true);

            migrationBuilder.CreateIndex(
                name: "IX_hospital_is_active",
                table: "hospital",
                column: "is_active");

            migrationBuilder.CreateIndex(
                name: "IX_hospital_configuration_hospital_id",
                table: "hospital_configuration",
                column: "hospital_id",
                unique: true);

            migrationBuilder.CreateIndex(
                name: "IX_patient_profile_csn",
                table: "patient_profile",
                column: "csn");

            migrationBuilder.CreateIndex(
                name: "IX_patient_profile_mrn",
                table: "patient_profile",
                column: "mrn");

            migrationBuilder.CreateIndex(
                name: "IX_patient_profile_user_id",
                table: "patient_profile",
                column: "user_id",
                unique: true);

            migrationBuilder.CreateIndex(
                name: "IX_room_hospital_id_room_number",
                table: "room",
                columns: new[] { "hospital_id", "room_number" },
                unique: true);

            migrationBuilder.CreateIndex(
                name: "IX_room_is_active",
                table: "room",
                column: "is_active");

            migrationBuilder.CreateIndex(
                name: "IX_room_patient_profile_id",
                table: "room",
                column: "patient_profile_id");

            migrationBuilder.CreateIndex(
                name: "IX_user_hospital_membership_approved_by_user_id",
                table: "user_hospital_membership",
                column: "approved_by_user_id");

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
                name: "IX_user_hospital_membership_status",
                table: "user_hospital_membership",
                column: "status");

            migrationBuilder.CreateIndex(
                name: "IX_user_hospital_membership_user_id_hospital_id_role",
                table: "user_hospital_membership",
                columns: new[] { "user_id", "hospital_id", "role" },
                unique: true);
        }

        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropTable(
                name: "care_assignment");

            migrationBuilder.DropTable(
                name: "hospital_configuration");

            migrationBuilder.DropTable(
                name: "room");

            migrationBuilder.DropTable(
                name: "user_hospital_membership");

            migrationBuilder.DropTable(
                name: "doctor_profile");

            migrationBuilder.DropTable(
                name: "patient_profile");

            migrationBuilder.DropTable(
                name: "hospital");
        }
    }
}
