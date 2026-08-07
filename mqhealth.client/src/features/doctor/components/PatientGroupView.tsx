import { useCallback, useEffect, useState } from "react";
import type {
    DatePreset,
    DoctorFilters,
    DoctorKpis,
    DoctorPatient,
    PaginatedDoctorMetrics,
} from "../types/doctor-dashboard.types";
import {
    getDoctorKpis,
    getDoctorMetrics,
    getDoctorPatients,
} from "../services/doctorDashboardService";
import DoctorKpisPanel from "./DoctorKpisPanel";
import DoctorMetricsTable from "./DoctorMetricsTable";
import Toast from "../../../shared/components/Toast";

type SubTab = "kpis" | "table";

const PRESETS: { value: DatePreset; label: string }[] = [
    { value: "today",     label: "Today" },
    { value: "yesterday", label: "Yesterday" },
    { value: "last7",     label: "Last 7 Days" },
    { value: "last30",    label: "Last 30 Days" },
    { value: "custom",    label: "Custom" },
];

function resolveRange(filters: DoctorFilters): [string, string] | null {
    const now   = new Date();
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    let from: Date;
    let to: Date;

    switch (filters.preset) {
        case "today":
            from = new Date(today);
            to   = new Date(today.getTime() + 86399999);
            break;
        case "yesterday":
            from = new Date(today.getTime() - 86400000);
            to   = new Date(today.getTime() - 1);
            break;
        case "last7":
            from = new Date(today.getTime() - 7 * 86400000);
            to   = new Date(today.getTime() + 86399999);
            break;
        case "last30":
            from = new Date(today.getTime() - 30 * 86400000);
            to   = new Date(today.getTime() + 86399999);
            break;
        case "custom":
            if (!filters.customFrom && !filters.customTo) return null;
            from = filters.customFrom ? new Date(filters.customFrom) : new Date(0);
            to   = filters.customTo
                ? (() => { const d = new Date(filters.customTo); d.setHours(23, 59, 59, 999); return d; })()
                : new Date(8640000000000000);
            break;
        default:
            from = new Date(today);
            to   = new Date(today.getTime() + 86399999);
    }
    return [from.toISOString(), to.toISOString()];
}

interface Props {
    activeOnly: boolean;
}

export default function PatientGroupView({ activeOnly }: Props) {
    const [subTab, setSubTab] = useState<SubTab>("kpis");

    // Draft filter state
    const [draft, setDraft] = useState<DoctorFilters>({
        preset: "last7",
        customFrom: "",
        customTo: "",
    });

    // Applied filter state (only updated on Apply)
    const [applied, setApplied] = useState<DoctorFilters>({
        preset: "last7",
        customFrom: "",
        customTo: "",
    });

    // Data
    const [patients, setPatients]   = useState<DoctorPatient[]>([]);
    const [kpis,     setKpis]       = useState<DoctorKpis | null>(null);
    const [metrics,  setMetrics]    = useState<PaginatedDoctorMetrics | null>(null);

    // UI state
    const [loadingKpis,    setLoadingKpis]    = useState(false);
    const [loadingMetrics, setLoadingMetrics] = useState(false);
    const [pageIndex,      setPageIndex]      = useState(0);
    const [sortBy,         setSortBy]         = useState("measuredat");
    const [sortDir,        setSortDir]        = useState<"asc" | "desc">("desc");
    const [toastMsg,       setToastMsg]       = useState("");
    const [toastType,      setToastType]      = useState<"success" | "error">("error");

    const showError = useCallback((msg: string) => {
        setToastMsg(msg);
        setToastType("error");
        setTimeout(() => setToastMsg(""), 4000);
    }, []);

    // Load the full (unscoped) patient list once for the dropdowns — kept
    // unscoped so the Hospital dropdown always lists every hospital the
    // doctor works at, regardless of which hospital is currently selected.
    useEffect(() => {
        getDoctorPatients(activeOnly).then((res) => {
            if (res.success && res.data) setPatients(res.data);
        });
    }, [activeOnly]);

    // Unique hospitals derived from patient list
    const hospitals = Array.from(
        new Map(patients.map((p) => [p.hospitalId, p.hospitalName])).entries()
    ).map(([id, name]) => ({ id, name }));

    const loadKpis = useCallback(async (filters: DoctorFilters) => {
        const range = resolveRange(filters);
        if (!range) { showError("Please select at least one date for the custom range."); return; }
        setLoadingKpis(true);
        const res = await getDoctorKpis({
            activeOnly,
            dateFromUtc: range[0],
            dateToUtc:   range[1],
            patientProfileId: filters.patientProfileId,
            hospitalId: filters.hospitalId,
        });
        setLoadingKpis(false);
        if (res.success && res.data) setKpis(res.data);
        else showError(res.message ?? "Failed to load KPIs.");
    }, [activeOnly, showError]);

    const loadMetrics = useCallback(async (filters: DoctorFilters, page: number, sb: string, sd: string) => {
        const range = resolveRange(filters);
        setLoadingMetrics(true);
        const res = await getDoctorMetrics({
            activeOnly,
            dateFromUtc: range?.[0],
            dateToUtc:   range?.[1],
            patientProfileId: filters.patientProfileId,
            hospitalId: filters.hospitalId,
            sortBy: sb,
            sortDirection: sd,
            pageIndex: page,
            pageSize: 20,
        });
        setLoadingMetrics(false);
        if (res.success && res.data) setMetrics(res.data);
        else showError(res.message ?? "Failed to load metrics.");
    }, [activeOnly, showError]);

    // Load on mount and when applied filters change
    useEffect(() => {
        loadKpis(applied);
        loadMetrics(applied, 0, sortBy, sortDir);
        setPageIndex(0);
    // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [applied, loadKpis, loadMetrics]);

    // Reload table when sort/page changes
    useEffect(() => {
        loadMetrics(applied, pageIndex, sortBy, sortDir);
    // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [pageIndex, sortBy, sortDir]);

    function handleApply() {
        if (draft.preset === "custom" && !draft.customFrom && !draft.customTo) {
            showError("Please enter at least one date for the custom range.");
            return;
        }
        setApplied({ ...draft });
    }

    function handleReset() {
        const reset: DoctorFilters = { preset: "last7", customFrom: "", customTo: "" };
        setDraft(reset);
        setApplied(reset);
    }

    function handleSort(col: string) {
        if (col === sortBy) {
            setSortDir((d) => (d === "asc" ? "desc" : "asc"));
        } else {
            setSortBy(col);
            setSortDir("desc");
        }
        setPageIndex(0);
    }

    const singlePatient = Boolean(applied.patientProfileId);

    return (
        <div className="doctor-card">
            {/* Filter bar */}
            <div className="doctor-filters">
                {/* Hospital filter */}
                <div className="doctor-filter-group">
                    <label>Hospital</label>
                    <select
                        value={draft.hospitalId ?? ""}
                        onChange={(e) => setDraft((d) => ({
                            ...d,
                            hospitalId: e.target.value || undefined,
                            patientProfileId: undefined,
                        }))}
                    >
                        <option value="">All hospitals</option>
                        {hospitals.map((h) => (
                            <option key={h.id} value={h.id}>{h.name}</option>
                        ))}
                    </select>
                </div>

                {/* Patient filter — requires a hospital to be selected first */}
                <div className="doctor-filter-group">
                    <label>Patient</label>
                    <select
                        value={draft.patientProfileId ?? ""}
                        disabled={!draft.hospitalId}
                        title={!draft.hospitalId ? "Select a hospital first" : undefined}
                        onChange={(e) => setDraft((d) => ({
                            ...d,
                            patientProfileId: e.target.value || undefined,
                        }))}
                    >
                        <option value="">
                            {draft.hospitalId ? "All patients" : "Select a hospital first"}
                        </option>
                        {draft.hospitalId &&
                            patients
                                .filter((p) => p.hospitalId === draft.hospitalId)
                                .map((p) => (
                                    <option key={p.patientProfileId} value={p.patientProfileId}>
                                        {p.fullName}{p.mrn ? ` (${p.mrn})` : ""}
                                    </option>
                                ))}
                    </select>
                </div>

                {/* Date preset */}
                <div className="doctor-preset-row">
                    <label>Date Range</label>
                    <div className="doctor-preset-pills">
                        {PRESETS.map((p) => (
                            <button
                                key={p.value}
                                type="button"
                                className={`doctor-preset-pill${draft.preset === p.value ? " active" : ""}`}
                                onClick={() => setDraft((d) => ({ ...d, preset: p.value }))}
                            >
                                {p.label}
                            </button>
                        ))}
                    </div>
                </div>

                {/* Custom date inputs */}
                {draft.preset === "custom" && (
                    <div className="doctor-filter-group">
                        <label>From / To</label>
                        <div className="doctor-date-range">
                            <input
                                type="date"
                                value={draft.customFrom}
                                onChange={(e) => setDraft((d) => ({ ...d, customFrom: e.target.value }))}
                            />
                            <span className="doctor-date-sep">&rarr;</span>
                            <input
                                type="date"
                                value={draft.customTo}
                                onChange={(e) => setDraft((d) => ({ ...d, customTo: e.target.value }))}
                            />
                        </div>
                    </div>
                )}

                {/* Actions */}
                <div className="doctor-filter-actions">
                    <button
                        type="button"
                        className="doctor-apply-btn"
                        onClick={handleApply}
                        disabled={loadingKpis || loadingMetrics}
                    >
                        Apply
                    </button>
                    <button type="button" className="doctor-reset-btn" onClick={handleReset}>
                        Reset
                    </button>
                </div>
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
                        singlePatient={singlePatient}
                        isLoading={loadingKpis}
                    />
                )}
                {subTab === "kpis" && loadingKpis && (
                    <div className="doctor-empty">Loading KPIs...</div>
                )}
                {subTab === "kpis" && !kpis && !loadingKpis && (
                    <div className="doctor-empty">No data available for the selected filters and date range.</div>
                )}
                {subTab === "table" && (
                    <DoctorMetricsTable
                        data={metrics ?? undefined}
                        isLoading={loadingMetrics}
                        showPatientColumn={!singlePatient}
                        sortBy={sortBy}
                        sortDirection={sortDir}
                        onSort={handleSort}
                        onPageChange={setPageIndex}
                    />
                )}
            </div>

            {toastMsg && <Toast message={toastMsg} type={toastType} />}
        </div>
    );
}
