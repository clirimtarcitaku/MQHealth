import { useCallback, useEffect, useState } from "react";
import { getPatientKpis } from "../services/patientMetricsService";
import type { PatientKpis } from "../types/patient.types";
import Toast from "../../../shared/components/Toast";

type DateRangePreset = "today" | "yesterday" | "last7" | "last30" | "custom";

const DATE_RANGE_PRESETS: { value: DateRangePreset; label: string }[] = [
    { value: "today",     label: "Today" },
    { value: "yesterday", label: "Yesterday" },
    { value: "last7",     label: "Last 7 Days" },
    { value: "last30",    label: "Last 30 Days" },
    { value: "custom",    label: "Custom Range" },
];

function getDateRangeForPreset(
    preset: DateRangePreset,
    customFrom: string,
    customTo: string
): [string, string] | null {
    const now   = new Date();
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());

    let from: Date;
    let to: Date = new Date(today);
    to.setDate(to.getDate() + 1);

    switch (preset) {
        case "today":
            from = new Date(today);
            break;
        case "yesterday":
            from = new Date(today);
            from.setDate(from.getDate() - 1);
            to   = new Date(today);
            break;
        case "last7":
            from = new Date(today);
            from.setDate(from.getDate() - 7);
            break;
        case "last30":
            from = new Date(today);
            from.setDate(from.getDate() - 30);
            break;
        case "custom":
            if (!customFrom && !customTo) return null;
            from = customFrom ? new Date(customFrom) : new Date(0);
            to   = customTo
                ? (() => { const d = new Date(customTo); d.setDate(d.getDate() + 1); return d; })()
                : new Date(8640000000000000);
            break;
        default:
            from = new Date(today);
    }

    return [from.toISOString(), new Date(to.getTime() - 1000).toISOString()];
}

function formatKpiDate(s?: string): string {
    if (!s) return '\u2014';
    return new Date(s).toLocaleString(undefined, {
        year: "numeric", month: "short", day: "numeric",
        hour: "2-digit", minute: "2-digit",
    });
}

function fmtNum(v?: number | null, decimals = 2): string {
    if (v == null) return "\u2014";
    return v.toFixed(decimals);
}

export default function KpisView() {
    const [kpis, setKpis] = useState<PatientKpis | null>(null);
    const [isLoading, setIsLoading] = useState(false);
    const [toastMessage, setToastMessage] = useState("");
    const [toastType, setToastType] = useState<"success" | "error">("success");

    // Draft
    const [draftPreset, setDraftPreset]       = useState<DateRangePreset>("today");
    const [draftCustomFrom, setDraftCustomFrom] = useState("");
    const [draftCustomTo, setDraftCustomTo]     = useState("");

    // Applied
    const [appliedPreset, setAppliedPreset]         = useState<DateRangePreset>("today");
    const [appliedCustomFrom, setAppliedCustomFrom]   = useState("");
    const [appliedCustomTo, setAppliedCustomTo]       = useState("");

    const showToast = useCallback((msg: string, type: "success" | "error") => {
        setToastMessage(msg);
        setToastType(type);
        setTimeout(() => setToastMessage(""), 3500);
    }, []);

    const loadKpis = useCallback(async () => {
        const range = getDateRangeForPreset(appliedPreset, appliedCustomFrom, appliedCustomTo);
        if (!range) {
            showToast("Please provide at least one date for the custom range.", "error");
            return;
        }
        const [from, to] = range;

        setIsLoading(true);
        try {
            const res = await getPatientKpis(from, to);
            if (res.success && res.data) {
                setKpis(res.data);
            } else {
                showToast(res.message || "Failed to load KPIs", "error");
                setKpis(null);
            }
        } catch {
            showToast("Error loading KPIs", "error");
            setKpis(null);
        } finally {
            setIsLoading(false);
        }
    }, [appliedPreset, appliedCustomFrom, appliedCustomTo, showToast]);

    useEffect(() => {
        loadKpis();
    }, [loadKpis]);

    const handleApply = () => {
        if (draftPreset === "custom" && !draftCustomFrom && !draftCustomTo) {
            showToast("Please enter at least a start or end date.", "error");
            return;
        }
        setAppliedPreset(draftPreset);
        setAppliedCustomFrom(draftCustomFrom);
        setAppliedCustomTo(draftCustomTo);
    };

    if (isLoading && !kpis) {
        return <div className="empty-state">Loading KPIs...</div>;
    }

    return (
        <div className="kpis-view-container">
            {/* Filter bar */}
            <div className="kpis-filters-panel">
                <div className="filter-section" style={{ flex: "1 1 auto" }}>
                    <span className="filter-label">Date Range</span>
                    <div className="preset-buttons">
                        {DATE_RANGE_PRESETS.map((p) => (
                            <button
                                key={p.value}
                                type="button"
                                className={`preset-button${draftPreset === p.value ? " active" : ""}`}
                                onClick={() => setDraftPreset(p.value)}
                                disabled={isLoading}
                            >
                                {p.label}
                            </button>
                        ))}
                    </div>
                </div>

                {draftPreset === "custom" && (
                    <div className="filter-section">
                        <span className="filter-label">Custom Range</span>
                        <div className="date-range-inputs">
                            <div className="date-input-group">
                                <span className="date-input-label">From</span>
                                <input
                                    type="date"
                                    value={draftCustomFrom}
                                    onChange={(e) => setDraftCustomFrom(e.target.value)}
                                    className="input-field"
                                    disabled={isLoading}
                                />
                            </div>
                            <span className="date-separator">&rarr;</span>
                            <div className="date-input-group">
                                <span className="date-input-label">To</span>
                                <input
                                    type="date"
                                    value={draftCustomTo}
                                    onChange={(e) => setDraftCustomTo(e.target.value)}
                                    className="input-field"
                                    disabled={isLoading}
                                />
                            </div>
                        </div>
                    </div>
                )}

                <div className="filter-actions">
                    <button
                        type="button"
                        className="filter-apply-btn"
                        onClick={handleApply}
                        disabled={isLoading}
                    >
                        {isLoading ? "Loading..." : "Apply"}
                    </button>
                </div>
            </div>

            {/* KPI cards */}
            {kpis ? (
                <div className="kpis-cards-container">
                    <div className="kpi-card">
                        <div className="kpi-card-title">Last Heart Rate</div>
                        <div className="kpi-value">
                            {kpis.lastHeartRateBpm != null ? `${kpis.lastHeartRateBpm} BPM` : "No data"}
                        </div>
                        <div className="kpi-timestamp">{formatKpiDate(kpis.lastHeartRateReadingAt)}</div>
                    </div>

                    <div className="kpi-card">
                        <div className="kpi-card-title">Avg Heart Rate</div>
                        <div className="kpi-value">
                            {kpis.averageHeartRateBpm != null
                                ? <>{fmtNum(kpis.averageHeartRateBpm, 0)} <span style={{ fontSize: '0.65em', opacity: 0.7 }}>BPM</span></>
                                : '\u2014'}
                        </div>
                        <div className="kpi-subtitle">{kpis.totalReadingsCount} readings</div>
                    </div>

                    <div className="kpi-card">
                        <div className="kpi-card-title">Last Temperature</div>
                        <div className="kpi-value">
                            {kpis.lastBodyTemperatureCelsius != null
                                ? `${kpis.lastBodyTemperatureCelsius.toFixed(2)} \u00B0C`
                                : "No data"}
                        </div>
                        <div className="kpi-timestamp">{formatKpiDate(kpis.lastTemperatureReadingAt)}</div>
                    </div>

                    <div className="kpi-card">
                        <div className="kpi-card-title">Avg Temperature</div>
                        <div className="kpi-value">
                            {kpis.averageBodyTemperatureCelsius != null
                                ? <>{fmtNum(kpis.averageBodyTemperatureCelsius)} <span style={{ fontSize: '0.65em', opacity: 0.7 }}>&deg;C</span></>
                                : '\u2014'}
                        </div>
                        <div className="kpi-subtitle">{kpis.totalReadingsCount} readings</div>
                    </div>

                    <div className="kpi-card info-card">
                        <div className="kpi-card-title">Total Readings</div>
                        <div className="kpi-value-large">{kpis.totalReadingsCount}</div>
                    </div>
                </div>
            ) : (
                <div className="empty-state">No KPI data available for the selected range.</div>
            )}

            {toastMessage && <Toast message={toastMessage} type={toastType} />}
        </div>
    );
}
