import { useCallback, useEffect, useState } from "react";
import { getPatientDeviceMetrics } from "../services/patientMetricsService";
import type { PaginatedPatientMetrics } from "../types/patient.types";
import Toast from "../../../shared/components/Toast";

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
    const [metrics, setMetrics] = useState<PaginatedPatientMetrics | null>(null);
    const [isLoading, setIsLoading] = useState(false);
    const [toastMessage, setToastMessage] = useState("");
    const [toastType, setToastType] = useState<"success" | "error">("success");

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

    const showToast = useCallback((msg: string, type: "success" | "error") => {
        setToastMessage(msg);
        setToastType(type);
        setTimeout(() => setToastMessage(""), 3500);
    }, []);

    const loadMetrics = useCallback(async () => {
        setIsLoading(true);
        try {
            const response = await getPatientDeviceMetrics(deviceId, {
                dateFromUtc: appliedDateFrom ? new Date(appliedDateFrom).toISOString() : undefined,
                dateToUtc: appliedDateTo ? endOfDay(appliedDateTo) : undefined,
                sortBy,
                sortDirection,
                pageIndex,
                pageSize,
            });

            if (response.success && response.data) {
                setMetrics(response.data);
            } else {
                showToast(response.message || "Failed to load metrics", "error");
                setMetrics(null);
            }
        } catch {
            showToast("Error loading metrics", "error");
            setMetrics(null);
        } finally {
            setIsLoading(false);
        }
    }, [deviceId, appliedDateFrom, appliedDateTo, sortBy, sortDirection, pageIndex, pageSize, showToast]);

    useEffect(() => {
        loadMetrics();
    }, [loadMetrics]);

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
        <div className="device-metrics-panel">
            <div className="panel-header">
                <button type="button" className="back-button" onClick={onBack}>
                    Back to Devices
                </button>
                <h2>{deviceName} &mdash; Metrics</h2>
            </div>

            {/* Filters */}
            <div className="filters-panel">
                <div className="filter-section">
                    <span className="filter-label">Date Range</span>
                    <div className="date-range-inputs">
                        <div className="date-input-group">
                            <span className="date-input-label">From</span>
                            <input
                                type="date"
                                value={draftDateFrom}
                                onChange={(e) => setDraftDateFrom(e.target.value)}
                                className="input-field"
                            />
                        </div>
                        <span className="date-separator">&rarr;</span>
                        <div className="date-input-group">
                            <span className="date-input-label">To</span>
                            <input
                                type="date"
                                value={draftDateTo}
                                onChange={(e) => setDraftDateTo(e.target.value)}
                                className="input-field"
                            />
                        </div>
                    </div>
                </div>

                <div className="filter-actions">
                    <button
                        type="button"
                        className="filter-apply-btn"
                        onClick={handleApply}
                        disabled={isLoading}
                    >
                        {isLoading ? "Loading..." : "Apply"}
                    </button>
                    <button
                        type="button"
                        className="filter-reset-btn"
                        onClick={handleReset}
                        disabled={isLoading}
                    >
                        Reset
                    </button>
                </div>
            </div>

            {/* Table */}
            <div className="table-container">
                {isLoading ? (
                    <div className="loading-state">Loading metrics...</div>
                ) : !metrics || metrics.items.length === 0 ? (
                    <div className="empty-state">No metrics found for this device.</div>
                ) : (
                    <>
                        <table className="metrics-table">
                            <thead>
                                <tr>
                                    <th
                                        className="sortable-header"
                                        onClick={() => handleSortChange("measuredat")}
                                    >
                                        Measured At{sortIcon("measuredat")}
                                    </th>
                                    <th
                                        className="sortable-header"
                                        onClick={() => handleSortChange("heartrate")}
                                    >
                                        Heart Rate{sortIcon("heartrate")}
                                    </th>
                                    <th
                                        className="sortable-header"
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

                        <div className="pagination-container">
                            <span className="pagination-info">
                                Page {currentPage} of {totalPages} ({metrics.totalCount} total)
                            </span>
                            <div className="pagination-controls">
                                <button
                                    type="button"
                                    className="pagination-btn"
                                    onClick={() => setPageIndex((i) => Math.max(0, i - 1))}
                                    disabled={pageIndex === 0 || isLoading}
                                >
                                    Previous
                                </button>
                                <button
                                    type="button"
                                    className="pagination-btn"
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

            {toastMessage && <Toast message={toastMessage} type={toastType} />}
        </div>
    );
}

