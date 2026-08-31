import { useCallback, useEffect, useState } from "react";
import type { DoctorCareAssignment, DoctorKpis, PaginatedDoctorMetrics } from "../types/doctor-dashboard.types";
import { getDoctorKpis, getDoctorMetrics } from "../services/doctorDashboardService";
import DoctorKpisPanel from "./DoctorKpisPanel";
import DoctorMetricsTable from "./DoctorMetricsTable";
import Toast from "../../../shared/components/Toast";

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

    const [kpis, setKpis] = useState<DoctorKpis | null>(null);
    const [metrics, setMetrics] = useState<PaginatedDoctorMetrics | null>(null);

    const [loadingKpis, setLoadingKpis] = useState(false);
    const [loadingMetrics, setLoadingMetrics] = useState(false);
    const [pageIndex, setPageIndex] = useState(0);
    const [sortBy, setSortBy] = useState("measuredat");
    const [sortDir, setSortDir] = useState<"asc" | "desc">("desc");
    const [toastMsg, setToastMsg] = useState("");

    const showError = useCallback((msg: string) => {
        setToastMsg(msg);
        setTimeout(() => setToastMsg(""), 4000);
    }, []);

    const loadKpis = useCallback(async () => {
        setLoadingKpis(true);
        const res = await getDoctorKpis({ careAssignmentId: assignment.id });
        setLoadingKpis(false);
        if (res.success && res.data) setKpis(res.data);
        else showError(res.message ?? "Failed to load KPIs.");
    }, [assignment.id, showError]);

    const loadMetrics = useCallback(async (page: number, sb: string, sd: string) => {
        setLoadingMetrics(true);
        const res = await getDoctorMetrics({
            careAssignmentId: assignment.id,
            sortBy: sb,
            sortDirection: sd,
            pageIndex: page,
            pageSize: 20,
        });
        setLoadingMetrics(false);
        if (res.success && res.data) setMetrics(res.data);
        else showError(res.message ?? "Failed to load metrics.");
    }, [assignment.id, showError]);

    useEffect(() => {
        loadKpis();
        loadMetrics(0, sortBy, sortDir);
        setPageIndex(0);
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [assignment.id]);

    useEffect(() => {
        loadMetrics(pageIndex, sortBy, sortDir);
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [pageIndex, sortBy, sortDir]);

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
        <div className="doctor-card">
            <div className="doctor-detail-header">
                <button type="button" className="doctor-back-btn" onClick={onBack}>
                    &larr; Back to patients
                </button>

                <div className="doctor-detail-title-row">
                    <h3>
                        {assignment.patientFullName}
                        {assignment.patientMrn && (
                            <span className="doctor-detail-mrn"> ({assignment.patientMrn})</span>
                        )}
                    </h3>
                    <span
                        className={`doctor-badge ${assignment.status === "Active" ? "doctor-badge-active" : "doctor-badge-ended"}`}
                    >
                        <span className="doctor-badge-dot" />
                        {assignment.status}
                    </span>
                </div>

                <div className="doctor-detail-meta">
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
                    <p className="doctor-detail-notes">{assignment.notes}</p>
                )}
            </div>

            {/* Sub-tabs */}
            <div className="doctor-subtabs scrollable-tabs">
                <button
                    type="button"
                    className={`doctor-subtab-btn${subTab === "kpis" ? " active" : ""}`}
                    onClick={() => setSubTab("kpis")}
                >
                    KPIs
                </button>
                <button
                    type="button"
                    className={`doctor-subtab-btn${subTab === "table" ? " active" : ""}`}
                    onClick={() => setSubTab("table")}
                >
                    Readings Table
                </button>
            </div>

            {/* Content */}
            <div className="doctor-tab-body">
                {subTab === "kpis" && kpis && (
                    <DoctorKpisPanel
                        kpis={kpis}
                        singlePatient={true}
                        isLoading={loadingKpis}
                    />
                )}
                {subTab === "kpis" && loadingKpis && (
                    <div className="doctor-empty">Loading KPIs...</div>
                )}
                {subTab === "kpis" && !kpis && !loadingKpis && (
                    <div className="doctor-empty">No data available for this care assignment.</div>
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

            {toastMsg && <Toast message={toastMsg} type="error" />}
        </div>
    );
}
