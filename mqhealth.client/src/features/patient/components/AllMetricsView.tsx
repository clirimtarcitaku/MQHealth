import { useMemo, useState } from "react";
import { usePatientMetrics } from "../services/patientQueries";
import QueryErrorToast from "../../../shared/components/QueryErrorToast";

import patientDashboardStyles from "../styles/patient-dashboard.module.css";
import { moduleClasses } from "../../../shared/utils/cx";

const cx = moduleClasses(patientDashboardStyles);

interface AllMetricsViewProps {
    onShowDeviceMetrics?: (deviceId: string, deviceName: string) => void;
}

type MetricType = "heartRate" | "temperature";

const METRIC_OPTIONS: { value: MetricType; label: string }[] = [
    { value: "heartRate", label: "Heart Rate (BPM)" },
    { value: "temperature", label: "Temperature (\u00B0C)" },
];

function endOfDay(dateStr: string): string {
    const d = new Date(dateStr);
    d.setDate(d.getDate() + 1);
    return new Date(d.getTime() - 1000).toISOString();
}

export default function AllMetricsView({ onShowDeviceMetrics }: AllMetricsViewProps) {

    // Draft (not yet applied)
    const [draftTypes, setDraftTypes] = useState<MetricType[]>(["heartRate", "temperature"]);
    const [draftFrom, setDraftFrom] = useState("");
    const [draftTo, setDraftTo] = useState("");

    // Applied (trigger API)
    const [appliedTypes, setAppliedTypes] = useState<MetricType[]>(["heartRate", "temperature"]);
    const [appliedFrom, setAppliedFrom] = useState("");
    const [appliedTo, setAppliedTo] = useState("");

    const [sortBy, setSortBy] = useState("measuredat");
    const [sortDirection, setSortDirection] = useState<"asc" | "desc">("desc");
    const [pageIndex, setPageIndex] = useState(0);
    const pageSize = 20;

    const metricsQuery = usePatientMetrics(
        {
            dateFromUtc: appliedFrom ? new Date(appliedFrom).toISOString() : undefined,
            dateToUtc: appliedTo ? endOfDay(appliedTo) : undefined,
            sortBy,
            sortDirection,
            pageIndex,
            pageSize,
        },
        appliedTypes.length > 0
    );

    const metrics = useMemo(() => {
        if (appliedTypes.length === 0) {
            return [];
        }

        const wantHR = appliedTypes.includes("heartRate");
        const wantTemp = appliedTypes.includes("temperature");

        return (metricsQuery.data?.items ?? []).filter((m) =>
            (wantHR && m.heartRateBpm != null) || (wantTemp && m.bodyTemperatureCelsius != null));
    }, [metricsQuery.data, appliedTypes]);

    const totalCount = appliedTypes.length > 0 ? metricsQuery.data?.totalCount ?? 0 : 0;
    const isLoading = metricsQuery.isFetching;

    const handleApply = () => {
        setPageIndex(0);
        setAppliedTypes(draftTypes);
        setAppliedFrom(draftFrom);
        setAppliedTo(draftTo);
    };

    const handleReset = () => {
        const defaultTypes: MetricType[] = ["heartRate", "temperature"];
        setDraftTypes(defaultTypes);
        setDraftFrom("");
        setDraftTo("");
        setSortBy("measuredat");
        setSortDirection("desc");
        setPageIndex(0);
        setAppliedTypes(defaultTypes);
        setAppliedFrom("");
        setAppliedTo("");
    };

    const toggleType = (t: MetricType) =>
        setDraftTypes((prev) =>
            prev.includes(t) ? prev.filter((x) => x !== t) : [...prev, t]
        );

    const handleSortChange = (col: string) => {
        if (sortBy === col) {
            setSortDirection((d) => (d === "asc" ? "desc" : "asc"));
        } else {
            setSortBy(col);
            setSortDirection("desc");
        }
        setPageIndex(0);
    };

    const sortIcon = (col: string) => {
        if (sortBy !== col) return <span style={{ opacity: 0.3, marginLeft: 4 }}>↕</span>;
        return <span style={{ marginLeft: 4, color: 'var(--primary-text)' }}>{sortDirection === 'asc' ? '↑' : '↓'}</span>;
    };

    const formatDate = (s: string) =>
        new Date(s).toLocaleString(undefined, {
            year: "numeric", month: "short", day: "numeric",
            hour: "2-digit", minute: "2-digit",
        });

    const showHR   = appliedTypes.includes("heartRate");
    const showTemp = appliedTypes.includes("temperature");
    const totalPages  = Math.ceil(totalCount / pageSize);
    const currentPage = pageIndex + 1;

    return (
        <div className={cx("metrics-view-container")}>
            {/* Filters */}
            <div className={cx("filters-panel")}>
                <div className={cx("filter-section")}>
                    <span className={cx("filter-label")}>Metric Types</span>
                    <div className={cx("checkbox-group")}>
                        {METRIC_OPTIONS.map((opt) => (
                            <label key={opt.value} className={cx("checkbox-label")}>
                                <input
                                    type="checkbox"
                                    checked={draftTypes.includes(opt.value)}
                                    onChange={() => toggleType(opt.value)}
                                />
                                <span>{opt.label}</span>
                            </label>
                        ))}
                    </div>
                </div>

                <div className={cx("filter-section")}>
                    <span className={cx("filter-label")}>Date Range</span>
                    <div className={cx("date-range-inputs")}>
                        <div className={cx("date-input-group")}>
                            <span className={cx("date-input-label")}>From</span>
                            <input
                                type="date"
                                value={draftFrom}
                                onChange={(e) => setDraftFrom(e.target.value)}
                                className={cx("input-field")}
                            />
                        </div>
                        <span className={cx("date-separator")}>&rarr;</span>
                        <div className={cx("date-input-group")}>
                            <span className={cx("date-input-label")}>To</span>
                            <input
                                type="date"
                                value={draftTo}
                                onChange={(e) => setDraftTo(e.target.value)}
                                className={cx("input-field")}
                            />
                        </div>
                    </div>
                </div>

                <div className={cx("filter-actions")}>
                    <button
                        type="button"
                        className={cx("filter-apply-btn")}
                        onClick={handleApply}
                        disabled={isLoading || draftTypes.length === 0}
                    >
                        {isLoading ? "Loading..." : "Apply"}
                    </button>
                    <button
                        type="button"
                        className={cx("filter-reset-btn")}
                        onClick={handleReset}
                        disabled={isLoading}
                    >
                        Reset
                    </button>
                </div>
            </div>

            {/* Table */}
            <div className={cx("table-container")}>
                {isLoading && metrics.length === 0 ? (
                    <div className={cx("loading-state")}>Loading metrics...</div>
                ) : metrics.length === 0 ? (
                    <div className={cx("empty-state")}>
                        {appliedTypes.length === 0
                            ? "Select at least one metric type and apply."
                            : "No metrics found for the selected filters."}
                    </div>
                ) : (
                    <>
                        <table data-refreshing={isLoading || undefined} className={cx("metrics-table")}>
                            <thead>
                                <tr>
                                    <th className={cx("sortable-header")} onClick={() => handleSortChange("measuredat")}>
                                        Measured At{sortIcon("measuredat")}
                                    </th>
                                    <th>Device</th>
                                    {showHR && (
                                        <th className={cx("sortable-header")} onClick={() => handleSortChange("heartrate")}>
                                            Heart Rate{sortIcon("heartrate")}
                                        </th>
                                    )}
                                    {showTemp && (
                                        <th className={cx("sortable-header")} onClick={() => handleSortChange("temperature")}>
                                            Temperature{sortIcon("temperature")}
                                        </th>
                                    )}
                                </tr>
                            </thead>
                            <tbody>
                                {metrics.map((m) => (
                                    <tr key={m.id}>
                                        <td>{formatDate(m.measuredAtUtc)}</td>
                                        <td
                                            className={cx("device-link")}
                                            role="button"
                                            tabIndex={0}
                                            onClick={() => onShowDeviceMetrics?.(m.medicalDeviceId, m.deviceName)}
                                            onKeyDown={(e) => e.key === "Enter" && onShowDeviceMetrics?.(m.medicalDeviceId, m.deviceName)}
                                        >
                                            {m.deviceName}
                                        </td>
                                        {showHR && (
                                            <td>{m.heartRateBpm != null ? `${m.heartRateBpm} BPM` : "-"}</td>
                                        )}
                                        {showTemp && (
                                            <td>
                                                {m.bodyTemperatureCelsius != null
                                                    ? `${m.bodyTemperatureCelsius.toFixed(2)} \u00B0C`
                                                    : "-"}
                                            </td>
                                        )}
                                    </tr>
                                ))}
                            </tbody>
                        </table>

                        <div className={cx("pagination-container")}>
                            <span className={cx("pagination-info")}>
                                Page {currentPage} of {totalPages} ({totalCount} total)
                            </span>
                            <div className={cx("pagination-controls")}>
                                <button
                                    type="button"
                                    className={cx("pagination-btn")}
                                    onClick={() => setPageIndex((i) => Math.max(0, i - 1))}
                                    disabled={pageIndex === 0 || isLoading}
                                >
                                    Previous
                                </button>
                                <button
                                    type="button"
                                    className={cx("pagination-btn")}
                                    onClick={() => setPageIndex((i) => Math.min(totalPages - 1, i + 1))}
                                    disabled={currentPage >= totalPages || isLoading}
                                >
                                    Next
                                </button>
                            </div>
                        </div>
                    </>
                )}
            </div>

            <QueryErrorToast error={metricsQuery.error} />
        </div>
    );
}
