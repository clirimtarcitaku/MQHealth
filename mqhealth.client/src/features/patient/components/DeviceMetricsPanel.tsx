import { useState } from "react";
import { usePatientDeviceMetrics } from "../services/patientQueries";
import QueryErrorToast from "../../../shared/components/QueryErrorToast";

import patientDashboardStyles from "../styles/patient-dashboard.module.css";
import { moduleClasses } from "../../../shared/utils/cx";

const cx = moduleClasses(patientDashboardStyles);

interface DeviceMetricsPanelProps {
    deviceId: string;
    deviceName: string;
    onBack: () => void;
}

function endOfDay(dateStr: string): string {
    const d = new Date(dateStr);
    d.setDate(d.getDate() + 1);
    return new Date(d.getTime() - 1000).toISOString();
}

export default function DeviceMetricsPanel({ deviceId, deviceName, onBack }: DeviceMetricsPanelProps) {

    // Draft filters (not yet applied)
    const [draftDateFrom, setDraftDateFrom] = useState("");
    const [draftDateTo, setDraftDateTo] = useState("");

    // Applied filters (trigger API call)
    const [appliedDateFrom, setAppliedDateFrom] = useState("");
    const [appliedDateTo, setAppliedDateTo] = useState("");

    const [sortBy, setSortBy] = useState("measuredat");
    const [sortDirection, setSortDirection] = useState<"asc" | "desc">("desc");
    const [pageIndex, setPageIndex] = useState(0);
    const pageSize = 20;

    const metricsQuery = usePatientDeviceMetrics(deviceId, {
        dateFromUtc: appliedDateFrom ? new Date(appliedDateFrom).toISOString() : undefined,
        dateToUtc: appliedDateTo ? endOfDay(appliedDateTo) : undefined,
        sortBy,
        sortDirection,
        pageIndex,
        pageSize,
    });

    const metrics = metricsQuery.data ?? null;
    const isLoading = metricsQuery.isFetching;

    const handleApply = () => {
        setPageIndex(0);
        setAppliedDateFrom(draftDateFrom);
        setAppliedDateTo(draftDateTo);
    };

    const handleReset = () => {
        setDraftDateFrom("");
        setDraftDateTo("");
        setSortBy("measuredat");
        setSortDirection("desc");
        setPageIndex(0);
        setAppliedDateFrom("");
        setAppliedDateTo("");
    };

    const handleSortChange = (col: string) => {
        if (sortBy === col) {
            setSortDirection((d) => (d === "asc" ? "desc" : "asc"));
        } else {
            setSortBy(col);
            setSortDirection("desc");
        }
        setPageIndex(0);
    };

    const sortIcon = (col: string) =>
        sortBy === col ? (sortDirection === "asc" ? " ^" : " v") : "";

    const formatDate = (s: string) =>
        new Date(s).toLocaleString(undefined, {
            year: "numeric", month: "short", day: "numeric",
            hour: "2-digit", minute: "2-digit",
        });

    const currentPage = pageIndex + 1;
    const totalPages = metrics ? Math.ceil(metrics.totalCount / pageSize) : 0;

    return (
        <div className={cx("device-metrics-panel")}>
            <div className={cx("panel-header")}>
                <button type="button" className={cx("back-button")} onClick={onBack}>
                    Back to Devices
                </button>
                <h2>{deviceName} &mdash; Metrics</h2>
            </div>

            {/* Filters */}
            <div className={cx("filters-panel")}>
                <div className={cx("filter-section")}>
                    <span className={cx("filter-label")}>Date Range</span>
                    <div className={cx("date-range-inputs")}>
                        <div className={cx("date-input-group")}>
                            <span className={cx("date-input-label")}>From</span>
                            <input
                                type="date"
                                value={draftDateFrom}
                                onChange={(e) => setDraftDateFrom(e.target.value)}
                                className={cx("input-field")}
                            />
                        </div>
                        <span className={cx("date-separator")}>&rarr;</span>
                        <div className={cx("date-input-group")}>
                            <span className={cx("date-input-label")}>To</span>
                            <input
                                type="date"
                                value={draftDateTo}
                                onChange={(e) => setDraftDateTo(e.target.value)}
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
                        disabled={isLoading}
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
                {isLoading && (!metrics || metrics.items.length === 0) ? (
                    <div className={cx("loading-state")}>Loading metrics...</div>
                ) : !metrics || metrics.items.length === 0 ? (
                    <div className={cx("empty-state")}>No metrics found for this device.</div>
                ) : (
                    <>
                        <table data-refreshing={isLoading || undefined} className={cx("metrics-table")}>
                            <thead>
                                <tr>
                                    <th
                                        className={cx("sortable-header")}
                                        onClick={() => handleSortChange("measuredat")}
                                    >
                                        Measured At{sortIcon("measuredat")}
                                    </th>
                                    <th
                                        className={cx("sortable-header")}
                                        onClick={() => handleSortChange("heartrate")}
                                    >
                                        Heart Rate{sortIcon("heartrate")}
                                    </th>
                                    <th
                                        className={cx("sortable-header")}
                                        onClick={() => handleSortChange("temperature")}
                                    >
                                        Temperature{sortIcon("temperature")}
                                    </th>
                                </tr>
                            </thead>
                            <tbody>
                                {metrics.items.map((metric) => (
                                    <tr key={metric.id}>
                                        <td>{formatDate(metric.measuredAtUtc)}</td>
                                        <td>
                                            {metric.heartRateBpm != null
                                                ? `${metric.heartRateBpm} BPM`
                                                : "-"}
                                        </td>
                                        <td>
                                            {metric.bodyTemperatureCelsius != null
                                                ? `${metric.bodyTemperatureCelsius.toFixed(2)} \u00B0C`
                                                : "-"}
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>

                        <div className={cx("pagination-container")}>
                            <span className={cx("pagination-info")}>
                                Page {currentPage} of {totalPages} ({metrics.totalCount} total)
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

