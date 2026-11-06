import { useCallback, useState } from "react";
import { usePatientKpis } from "../services/patientQueries";
import QueryErrorToast from "../../../shared/components/QueryErrorToast";
import Toast from "../../../shared/components/Toast";

import patientDashboardStyles from "../styles/patient-dashboard.module.css";
import { moduleClasses } from "../../../shared/utils/cx";

const cx = moduleClasses(patientDashboardStyles);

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
    }, []);

    // Presets are relative to "now", so the range is fixed when it is applied.
    const range = getDateRangeForPreset(appliedPreset, appliedCustomFrom, appliedCustomTo);
    const kpisQuery = usePatientKpis(range?.[0] ?? "", range?.[1] ?? "", range !== null);
    const kpis = kpisQuery.data ?? null;
    const isLoading = kpisQuery.isFetching;

    const handleApply = () => {
        if (draftPreset === "custom" && !draftCustomFrom && !draftCustomTo) {
            showToast("Please enter at least a start or end date.", "error");
            return;
        }
        setAppliedPreset(draftPreset);
        setAppliedCustomFrom(draftCustomFrom);
        setAppliedCustomTo(draftCustomTo);
    };

    const errorToast = <QueryErrorToast error={kpisQuery.error} />;

    if (isLoading && !kpis) {
        return <div className={cx("empty-state")}>Loading KPIs...</div>;
    }

    return (
        <div className={cx("kpis-view-container")}>
            {errorToast}
            {/* Filter bar */}
            <div className={cx("kpis-filters-panel")}>
                <div className={cx("filter-section")} style={{ flex: "1 1 auto" }}>
                    <span className={cx("filter-label")}>Date Range</span>
                    <div className={cx("preset-buttons")}>
                        {DATE_RANGE_PRESETS.map((p) => (
                            <button
                                key={p.value}
                                type="button"
                                className={cx(`preset-button${draftPreset === p.value ? " active" : ""}`)}
                                onClick={() => setDraftPreset(p.value)}
                                disabled={isLoading}
                            >
                                {p.label}
                            </button>
                        ))}
                    </div>
                </div>

                {draftPreset === "custom" && (
                    <div className={cx("filter-section")}>
                        <span className={cx("filter-label")}>Custom Range</span>
                        <div className={cx("date-range-inputs")}>
                            <div className={cx("date-input-group")}>
                                <span className={cx("date-input-label")}>From</span>
                                <input
                                    type="date"
                                    value={draftCustomFrom}
                                    onChange={(e) => setDraftCustomFrom(e.target.value)}
                                    className={cx("input-field")}
                                    disabled={isLoading}
                                />
                            </div>
                            <span className={cx("date-separator")}>&rarr;</span>
                            <div className={cx("date-input-group")}>
                                <span className={cx("date-input-label")}>To</span>
                                <input
                                    type="date"
                                    value={draftCustomTo}
                                    onChange={(e) => setDraftCustomTo(e.target.value)}
                                    className={cx("input-field")}
                                    disabled={isLoading}
                                />
                            </div>
                        </div>
                    </div>
                )}

                <div className={cx("filter-actions")}>
                    <button
                        type="button"
                        className={cx("filter-apply-btn")}
                        onClick={handleApply}
                        disabled={isLoading}
                    >
                        {isLoading ? "Loading..." : "Apply"}
                    </button>
                </div>
            </div>

            {/* KPI cards */}
            {kpis ? (
                <div className={cx("kpis-cards-container")}>
                    {kpis.lastHeartRateBpm != null && (
                        <div className={cx("kpi-card")}>
                            <div className={cx("kpi-card-title")}>Last Heart Rate</div>
                            <div className={cx("kpi-value")}>{kpis.lastHeartRateBpm} <span className={cx("kpi-unit")}>BPM</span></div>
                            <div className={cx("kpi-timestamp")}>{formatKpiDate(kpis.lastHeartRateReadingAt)}</div>
                        </div>
                    )}

                    {kpis.averageHeartRateBpm != null && (
                        <div className={cx("kpi-card")}>
                            <div className={cx("kpi-card-title")}>Avg Heart Rate</div>
                            <div className={cx("kpi-value")}>
                                {fmtNum(kpis.averageHeartRateBpm, 0)} <span className={cx("kpi-unit")}>BPM</span>
                            </div>
                            <div className={cx("kpi-subtitle")}>{kpis.totalReadingsCount} readings</div>
                        </div>
                    )}

                    {kpis.lastBodyTemperatureCelsius != null && (
                        <div className={cx("kpi-card")}>
                            <div className={cx("kpi-card-title")}>Last Temperature</div>
                            <div className={cx("kpi-value")}>{kpis.lastBodyTemperatureCelsius.toFixed(2)} <span className={cx("kpi-unit")}>&deg;C</span></div>
                            <div className={cx("kpi-timestamp")}>{formatKpiDate(kpis.lastTemperatureReadingAt)}</div>
                        </div>
                    )}

                    {kpis.averageBodyTemperatureCelsius != null && (
                        <div className={cx("kpi-card")}>
                            <div className={cx("kpi-card-title")}>Avg Temperature</div>
                            <div className={cx("kpi-value")}>
                                {fmtNum(kpis.averageBodyTemperatureCelsius)} <span className={cx("kpi-unit")}>&deg;C</span>
                            </div>
                            <div className={cx("kpi-subtitle")}>{kpis.totalReadingsCount} readings</div>
                        </div>
                    )}

                    <div className={cx("kpi-card info-card")}>
                        <div className={cx("kpi-card-title")}>Total Readings</div>
                        <div className={cx("kpi-value-large")}>{kpis.totalReadingsCount}</div>
                    </div>
                </div>
            ) : (
                <div className={cx("empty-state")}>No KPI data available for the selected range.</div>
            )}

            {toastMessage && <Toast message={toastMessage} onClose={() => setToastMessage("")} type={toastType} />}
        </div>
    );
}
