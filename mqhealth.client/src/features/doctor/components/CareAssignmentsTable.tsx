import type { DoctorCareAssignment } from "../types/doctor-dashboard.types";

import doctorDashboardStyles from "../styles/doctor-dashboard.module.css";
import { moduleClasses } from "../../../shared/utils/cx";

const cx = moduleClasses(doctorDashboardStyles);

interface Props {
    data: DoctorCareAssignment[];
    isLoading: boolean;
    onSelect: (assignment: DoctorCareAssignment) => void;
}

function fmtDate(s?: string): string {
    if (!s) return "-";
    return new Date(s).toLocaleDateString(undefined, {
        month: "short", day: "numeric", year: "numeric",
    });
}

export default function CareAssignmentsTable({ data, isLoading, onSelect }: Props) {
    if (isLoading && data.length === 0) {
        return <div className={cx("doctor-empty")}>Loading care assignments...</div>;
    }

    if (data.length === 0) {
        return (
            <div className={cx("doctor-empty")}>
                <strong>No care assignments found</strong>
                You have no patients assigned to you yet.
            </div>
        );
    }

    return (
        <div className={cx("doctor-table-wrapper")} data-refreshing={isLoading || undefined}>
            <table className={cx("doctor-table")}>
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
                            <td style={{ fontWeight: 600, color: "var(--text)" }}>
                                {row.patientFullName}
                                {row.patientMrn && (
                                    <span style={{ color: "var(--subtle)", fontWeight: 500 }}> ({row.patientMrn})</span>
                                )}
                            </td>
                            <td>{row.hospitalName}</td>
                            <td>
                                <span
                                    className={cx(`doctor-badge ${row.status === "Active" ? "doctor-badge-active" : "doctor-badge-ended"}`)}
                                >
                                    <span className={cx("doctor-badge-dot")} />
                                    {row.status}
                                </span>
                            </td>
                            <td style={{ color: "var(--muted)" }}>{fmtDate(row.assignedAt)}</td>
                            <td style={{ color: "var(--muted)" }}>{fmtDate(row.endedAt)}</td>
                        </tr>
                    ))}
                </tbody>
            </table>
        </div>
    );
}
