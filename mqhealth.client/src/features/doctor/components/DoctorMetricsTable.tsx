import type { DoctorMetricRow, PaginatedDoctorMetrics } from "../types/doctor-dashboard.types";

import doctorDashboardStyles from "../styles/doctor-dashboard.module.css";
import { moduleClasses } from "../../../shared/utils/cx";

const cx = moduleClasses(doctorDashboardStyles);

interface Props {
    data?: PaginatedDoctorMetrics;
    isLoading: boolean;
    sortBy: string;
    sortDirection: "asc" | "desc";
    onSort: (col: string) => void;
    onPageChange: (page: number) => void;
}

function fmtDate(s: string): string {
    return new Date(s).toLocaleString(undefined, {
        month: "short", day: "numeric", year: "numeric",
        hour: "2-digit", minute: "2-digit",
    });
}

function MetricBadge({ value, unit, className }: { value?: number | null; unit: string; className: string }) {
    if (value == null) return <span className={cx("badge badge-none")}>-</span>;
    return <span className={cx(`badge ${className}`)}>{Number(value).toFixed(unit === "°C" ? 2 : 0)} {unit}</span>;
}

export default function DoctorMetricsTable({
    data,
    isLoading,
    sortBy,
    sortDirection,
    onSort,
    onPageChange,
}: Props) {
    if (isLoading && (!data || data.items.length === 0)) {
        return <div className={cx("doctor-empty")}>Loading metrics...</div>;
    }

    if (!data || data.items.length === 0) {
        return (
            <div className={cx("doctor-empty")}>
                <strong>No metrics found</strong>
                No readings were captured during this care assignment.
            </div>
        );
    }

    const { items, totalCount, pageIndex, pageSize, hasNextPage, hasPreviousPage } = data;
    const from = pageIndex * pageSize + 1;
    const to = Math.min(from + pageSize - 1, totalCount);

    return (
        <div>
            <div className={cx("doctor-table-wrapper")} data-refreshing={isLoading || undefined}>
                <table className={cx("doctor-table")}>
                    <thead>
                        <tr>
                            <th onClick={() => onSort("measuredat")} style={{ cursor: "pointer" }}>
                                Measured At
                                {sortBy === "measuredat"
                                    ? <span style={{ marginLeft: 4, color: "var(--primary-text)" }}>{sortDirection === "asc" ? "↑" : "↓"}</span>
                                    : <span style={{ opacity: 0.3, marginLeft: 4 }}>↕</span>}
                            </th>
                            <th onClick={() => onSort("heartrate")} style={{ cursor: "pointer" }}>
                                Heart Rate
                                {sortBy === "heartrate"
                                    ? <span style={{ marginLeft: 4, color: "var(--primary-text)" }}>{sortDirection === "asc" ? "↑" : "↓"}</span>
                                    : <span style={{ opacity: 0.3, marginLeft: 4 }}>↕</span>}
                            </th>
                            <th onClick={() => onSort("temperature")} style={{ cursor: "pointer" }}>
                                Temperature
                                {sortBy === "temperature"
                                    ? <span style={{ marginLeft: 4, color: "var(--primary-text)" }}>{sortDirection === "asc" ? "↑" : "↓"}</span>
                                    : <span style={{ opacity: 0.3, marginLeft: 4 }}>↕</span>}
                            </th>
                            <th>Device</th>
                        </tr>
                    </thead>
                    <tbody>
                        {items.map((row: DoctorMetricRow) => (
                            <tr key={row.id}>
                                <td style={{ color: "var(--muted)" }}>{fmtDate(row.measuredAtUtc)}</td>
                                <td>
                                    <MetricBadge value={row.heartRateBpm} unit="BPM" className={cx("badge-hr")} />
                                </td>
                                <td>
                                    <MetricBadge value={row.bodyTemperatureCelsius} unit="°C" className={cx("badge-temp")} />
                                </td>
                                <td style={{ color: "var(--subtle)", fontSize: 13 }}>{row.deviceName}</td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>

            <div className={cx("doctor-pagination")}>
                <span className={cx("doctor-pagination-info")}>
                    Showing {from}–{to} of {totalCount.toLocaleString()} readings
                </span>
                <div className={cx("doctor-pagination-btns")}>
                    <button
                        type="button"
                        className={cx("doctor-page-btn")}
                        onClick={() => onPageChange(pageIndex - 1)}
                        disabled={!hasPreviousPage}
                    >
                        &larr; Prev
                    </button>
                    <button
                        type="button"
                        className={cx("doctor-page-btn active")}
                        disabled
                    >
                        {pageIndex + 1}
                    </button>
                    <button
                        type="button"
                        className={cx("doctor-page-btn")}
                        onClick={() => onPageChange(pageIndex + 1)}
                        disabled={!hasNextPage}
                    >
                        Next &rarr;
                    </button>
                </div>
            </div>
        </div>
    );
}
