import type { DoctorCareAssignment } from "../types/doctor-dashboard.types";

interface Props {
    data: DoctorCareAssignment[];
    isLoading: boolean;
    onSelect: (assignment: DoctorCareAssignment) => void;
}

function fmtDate(s?: string): string {
    if (!s) return "—";
    return new Date(s).toLocaleDateString(undefined, {
        month: "short", day: "numeric", year: "numeric",
    });
}

export default function CareAssignmentsTable({ data, isLoading, onSelect }: Props) {
    if (isLoading) {
        return <div className="doctor-empty">Loading care assignments...</div>;
    }

    if (data.length === 0) {
        return (
            <div className="doctor-empty">
                <strong>No care assignments found</strong>
                You have no patients assigned to you yet.
            </div>
        );
    }

    return (
        <div className="doctor-table-wrapper">
            <table className="doctor-table">
                <thead>
                    <tr>
                        <th>Patient</th>
                        <th>Hospital</th>
                        <th>Status</th>
                        <th>Assigned</th>
                        <th>Ended</th>
                    </tr>
                </thead>
                <tbody>
                    {data.map((row) => (
                        <tr
                            key={row.id}
                            onClick={() => onSelect(row)}
                            style={{ cursor: "pointer" }}
                        >
                            <td style={{ fontWeight: 600, color: "#0c1f2c" }}>
                                {row.patientFullName}
                                {row.patientMrn && (
                                    <span style={{ color: "#94a3b8", fontWeight: 500 }}> ({row.patientMrn})</span>
                                )}
                            </td>
                            <td>{row.hospitalName}</td>
                            <td>
                                <span
                                    className={`doctor-badge ${row.status === "Active" ? "doctor-badge-active" : "doctor-badge-ended"}`}
                                >
                                    <span className="doctor-badge-dot" />
                                    {row.status}
                                </span>
                            </td>
                            <td style={{ color: "#64748b" }}>{fmtDate(row.assignedAt)}</td>
                            <td style={{ color: "#64748b" }}>{fmtDate(row.endedAt)}</td>
                        </tr>
                    ))}
                </tbody>
            </table>
        </div>
    );
}
