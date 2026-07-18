import type { DoctorMetricRow, PaginatedDoctorMetrics } from "../types/doctor-dashboard.types";

interface Props {
    data?: PaginatedDoctorMetrics;
    isLoading: boolean;
    showPatientColumn: boolean;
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
    if (value == null) return <span className="badge badge-none">—</span>;
    return <span className={`badge ${className}`}>{Number(value).toFixed(unit === "°C" ? 2 : 0)} {unit}</span>;
}

export default function DoctorMetricsTable({
    data,
    isLoading,
    showPatientColumn,
    sortBy,
    sortDirection,
    onSort,
    onPageChange,
}: Props) {
    if (isLoading) {
        return <div className="doctor-empty">Loading metrics...</div>;
    }

    if (!data || data.items.length === 0) {
        return (
            <div className="doctor-empty">
                <strong>No metrics found</strong>
                Try adjusting your filters or date range.
            </div>
        );
    }

    const { items, totalCount, pageIndex, pageSize, hasNextPage, hasPreviousPage } = data;
    const from = pageIndex * pageSize + 1;
    const to = Math.min(from + pageSize - 1, totalCount);

    return (
        <div>
            <div className="doctor-table-wrapper">
                <table className="doctor-table">
                    <thead>
                        <tr>
                            {showPatientColumn && (
                                <th>Patient</th>
                            )}
                            <th onClick={() => onSort("measuredat")} style={{ cursor: "pointer" }}>
                                Measured At
                                {sortBy === "measuredat"
                                    ? <span style={{ marginLeft: 4, color: "#0f766e" }}>{sortDirection === "asc" ? "↑" : "↓"}</span>
                                    : <span style={{ opacity: 0.3, marginLeft: 4 }}>↕</span>}
                            </th>
                            <th onClick={() => onSort("heartrate")} style={{ cursor: "pointer" }}>
                                Heart Rate
                                {sortBy === "heartrate"
                                    ? <span style={{ marginLeft: 4, color: "#0f766e" }}>{sortDirection === "asc" ? "↑" : "↓"}</span>
                                    : <span style={{ opacity: 0.3, marginLeft: 4 }}>↕</span>}
                            </th>
                            <th onClick={() => onSort("temperature")} style={{ cursor: "pointer" }}>
                                Temperature
                                {sortBy === "temperature"
                                    ? <span style={{ marginLeft: 4, color: "#0f766e" }}>{sortDirection === "asc" ? "↑" : "↓"}</span>
                                    : <span style={{ opacity: 0.3, marginLeft: 4 }}>↕</span>}
                            </th>
                            <th>Device</th>
                        </tr>
                    </thead>
                    <tbody>
                        {items.map((row: DoctorMetricRow) => (
                            <tr key={row.id}>
                                {showPatientColumn && (
                                    <td style={{ fontWeight: 600 }}>
                                        {row.patientFullName ?? "—"}
                                    </td>
                                )}
                                <td style={{ color: "#64748b" }}>{fmtDate(row.measuredAtUtc)}</td>
                                <td>
                                    <MetricBadge value={row.heartRateBpm} unit="BPM" className="badge-hr" />
                                </td>
                                <td>
                                    <MetricBadge value={row.bodyTemperatureCelsius} unit="°C" className="badge-temp" />
                                </td>
                                <td style={{ color: "#94a3b8", fontSize: 13 }}>{row.deviceName}</td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>

            <div className="doctor-pagination">
                <span className="doctor-pagination-info">
                    Showing {from}–{to} of {totalCount.toLocaleString()} readings
                </span>
                <div className="doctor-pagination-btns">
                    <button
                        type="button"
                        className="doctor-page-btn"
                        onClick={() => onPageChange(pageIndex - 1)}
                        disabled={!hasPreviousPage}
                    >
                        &larr; Prev
                    </button>
                    <button
                        type="button"
                        className="doctor-page-btn active"
                        disabled
                    >
                        {pageIndex + 1}
                    </button>
                    <button
                        type="button"
                        className="doctor-page-btn"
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
