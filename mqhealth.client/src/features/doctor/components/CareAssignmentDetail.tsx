import { useState } from "react";
import type { DoctorCareAssignment } from "../types/doctor-dashboard.types";
import { useDoctorKpis, useDoctorMetrics } from "../services/doctorQueries";
import QueryErrorToast from "../../../shared/components/QueryErrorToast";
import DoctorKpisPanel from "./DoctorKpisPanel";
import DoctorMetricsTable from "./DoctorMetricsTable";

import doctorDashboardStyles from "../styles/doctor-dashboard.module.css";
import { moduleClasses } from "../../../shared/utils/cx";

const cx = moduleClasses(doctorDashboardStyles);

type SubTab = "kpis" | "table";

interface Props {
    assignment: DoctorCareAssignment;
    onBack: () => void;
}

function fmtDate(s?: string): string {
    if (!s) return "-";
    return new Date(s).toLocaleDateString(undefined, {
        month: "short", day: "numeric", year: "numeric",
    });
}

export default function CareAssignmentDetail({ assignment, onBack }: Props) {
    const [subTab, setSubTab] = useState<SubTab>("kpis");

    const [pageIndex, setPageIndex] = useState(0);
    const [sortBy, setSortBy] = useState("measuredat");
    const [sortDir, setSortDir] = useState<"asc" | "desc">("desc");
    const kpisQuery = useDoctorKpis(assignment);
    const metricsQuery = useDoctorMetrics(assignment, {
        sortBy,
        sortDirection: sortDir,
        pageIndex,
        pageSize: 20,
    });

    const kpis = kpisQuery.data ?? null;
    const metrics = metricsQuery.data ?? null;
    const loadingKpis = kpisQuery.isFetching;
    const loadingMetrics = metricsQuery.isFetching;

    function handleSort(col: string) {
        if (col === sortBy) {
            setSortDir((d) => (d === "asc" ? "desc" : "asc"));
        } else {
            setSortBy(col);
            setSortDir("desc");
        }
        setPageIndex(0);
    }

    return (
        <div className={cx("doctor-card")}>
            <div className={cx("doctor-detail-header")}>
                <button type="button" className={cx("doctor-back-btn")} onClick={onBack}>
                    &larr; Back to patients
                </button>

                <div className={cx("doctor-detail-title-row")}>
                    <h3>
                        {assignment.patientFullName}
                        {assignment.patientMrn && (
                            <span className={cx("doctor-detail-mrn")}> ({assignment.patientMrn})</span>
                        )}
                    </h3>
                    <span
                        className={cx(`doctor-badge ${assignment.status === "Active" ? "doctor-badge-active" : "doctor-badge-ended"}`)}
                    >
                        <span className={cx("doctor-badge-dot")} />
                        {assignment.status}
                    </span>
                </div>

                <div className={cx("doctor-detail-meta")}>
                    <span>{assignment.hospitalName}</span>
                    <span>&middot;</span>
                    <span>Assigned {fmtDate(assignment.assignedAt)}</span>
                    {assignment.endedAt && (
                        <>
                            <span>&middot;</span>
                            <span>Ended {fmtDate(assignment.endedAt)}</span>
                        </>
                    )}
                </div>

                {assignment.notes && (
                    <p className={cx("doctor-detail-notes")}>{assignment.notes}</p>
                )}
            </div>

            {/* Sub-tabs */}
            <div className={cx("doctor-subtabs scrollable-tabs")}>
                <button
                    type="button"
                    className={cx(`doctor-subtab-btn${subTab === "kpis" ? " active" : ""}`)}
                    onClick={() => setSubTab("kpis")}
                >
                    KPIs
                </button>
                <button
                    type="button"
                    className={cx(`doctor-subtab-btn${subTab === "table" ? " active" : ""}`)}
                    onClick={() => setSubTab("table")}
                >
                    Readings Table
                </button>
            </div>

            {/* Content */}
            <div className={cx("doctor-tab-body")}>
                {subTab === "kpis" && kpis && (
                    <DoctorKpisPanel
                        kpis={kpis}
                        singlePatient={true}
                        isLoading={loadingKpis}
                    />
                )}
                {subTab === "kpis" && loadingKpis && (
                    <div className={cx("doctor-empty")}>Loading KPIs...</div>
                )}
                {subTab === "kpis" && !kpis && !loadingKpis && (
                    <div className={cx("doctor-empty")}>No data available for this care assignment.</div>
                )}
                {subTab === "table" && (
                    <DoctorMetricsTable
                        data={metrics ?? undefined}
                        isLoading={loadingMetrics}
                        sortBy={sortBy}
                        sortDirection={sortDir}
                        onSort={handleSort}
                        onPageChange={setPageIndex}
                    />
                )}
            </div>

            <QueryErrorToast error={kpisQuery.error ?? metricsQuery.error} />
        </div>
    );
}
