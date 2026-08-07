import type { DoctorKpis } from "../types/doctor-dashboard.types";

interface Props {
    kpis: DoctorKpis;
    singlePatient: boolean;
    isLoading: boolean;
}

function fmt(v?: number | null, decimals = 1): string {
    if (v == null) return "—";
    return Number(v).toFixed(decimals);
}

function fmtDate(s?: string | null): string {
    if (!s) return "—";
    return new Date(s).toLocaleString(undefined, {
        month: "short", day: "numeric",
        hour: "2-digit", minute: "2-digit",
    });
}

export default function DoctorKpisPanel({ kpis, singlePatient, isLoading }: Props) {
    if (isLoading) {
        return <div className="doctor-empty">Loading KPIs...</div>;
    }

    if (kpis.totalReadingsCount === 0 && !kpis.liveHeartRateBpm && !kpis.liveBodyTemperatureCelsius) {
        return (
            <div className="doctor-empty">
                <strong>No data available</strong>
                No readings found for the selected filters and date range.
            </div>
        );
    }

    const hasHeartRate = kpis.averageHeartRateBpm != null;
    const hasTemperature = kpis.averageBodyTemperatureCelsius != null;
    const hasLastHeartRate = kpis.lastHeartRateBpm != null;
    const hasLastTemperature = kpis.lastBodyTemperatureCelsius != null;

    return (
        <div>
            {/* Live state — only when single patient selected */}
            {singlePatient && (kpis.liveHeartRateBpm != null || kpis.liveBodyTemperatureCelsius != null) && (
                <>
                    <div style={{ marginBottom: 10, display: "flex", alignItems: "center", gap: 8 }}>
                        <span style={{ fontSize: 12, fontWeight: 700, color: "#0f766e", textTransform: "uppercase", letterSpacing: "0.5px" }}>
                            Live State
                        </span>
                        <span style={{ fontSize: 11, color: "#64748b" }}>
                            {fmtDate(kpis.liveMeasuredAt)}
                        </span>
                    </div>
                    <div className="doctor-kpis-grid" style={{ marginBottom: 28 }}>
                        {kpis.liveHeartRateBpm != null && (
                            <div className="doctor-kpi-card live">
                                <div className="doctor-kpi-icon">&#10084;&#65039;</div>
                                <div className="doctor-kpi-label">Live Heart Rate</div>
                                <div className="doctor-kpi-value live-value">
                                    {kpis.liveHeartRateBpm} <span style={{ fontSize: 16 }}>BPM</span>
                                </div>
                                <div className="doctor-kpi-sub">Current reading</div>
                            </div>
                        )}
                        {kpis.liveBodyTemperatureCelsius != null && (
                            <div className="doctor-kpi-card live">
                                <div className="doctor-kpi-icon">&#127777;&#65039;</div>
                                <div className="doctor-kpi-label">Live Temperature</div>
                                <div className="doctor-kpi-value live-value">
                                    {fmt(kpis.liveBodyTemperatureCelsius)} <span style={{ fontSize: 16 }}>&deg;C</span>
                                </div>
                                <div className="doctor-kpi-sub">Current reading</div>
                            </div>
                        )}
                    </div>
                </>
            )}

            {/* Aggregate KPIs */}
            <div className="doctor-kpis-grid">
                {/* Heart rate average */}
                {hasHeartRate && (
                    <div className="doctor-kpi-card">
                        <div className="doctor-kpi-icon">&#128147;</div>
                        <div className="doctor-kpi-label">Avg Heart Rate</div>
                        <div className="doctor-kpi-value">
                            {fmt(kpis.averageHeartRateBpm, 0)} <span style={{ fontSize: 16 }}>BPM</span>
                        </div>
                        {(kpis.minHeartRateBpm != null || kpis.maxHeartRateBpm != null) && (
                            <div className="doctor-kpi-range">
                                <span>Min {kpis.minHeartRateBpm ?? "—"}</span>
                                <span>Max {kpis.maxHeartRateBpm ?? "—"}</span>
                            </div>
                        )}
                    </div>
                )}

                {/* Temperature average */}
                {hasTemperature && (
                    <div className="doctor-kpi-card">
                        <div className="doctor-kpi-icon">&#129668;</div>
                        <div className="doctor-kpi-label">Avg Temperature</div>
                        <div className="doctor-kpi-value">
                            {fmt(kpis.averageBodyTemperatureCelsius)} <span style={{ fontSize: 16 }}>&deg;C</span>
                        </div>
                        {(kpis.minBodyTemperatureCelsius != null || kpis.maxBodyTemperatureCelsius != null) && (
                            <div className="doctor-kpi-range">
                                <span>Min {fmt(kpis.minBodyTemperatureCelsius)}</span>
                                <span>Max {fmt(kpis.maxBodyTemperatureCelsius)}</span>
                            </div>
                        )}
                    </div>
                )}

                {/* Last heart rate */}
                {hasLastHeartRate && (
                    <div className="doctor-kpi-card highlight">
                        <div className="doctor-kpi-icon">&#128337;</div>
                        <div className="doctor-kpi-label">Last Heart Rate</div>
                        <div className="doctor-kpi-value">
                            {kpis.lastHeartRateBpm} <span style={{ fontSize: 16 }}> BPM</span>
                        </div>
                        <div className="doctor-kpi-sub">{fmtDate(kpis.lastHeartRateReadingAt)}</div>
                    </div>
                )}

                {/* Last temperature */}
                {hasLastTemperature && (
                    <div className="doctor-kpi-card highlight">
                        <div className="doctor-kpi-icon">&#128197;</div>
                        <div className="doctor-kpi-label">Last Temperature</div>
                        <div className="doctor-kpi-value">
                            {fmt(kpis.lastBodyTemperatureCelsius)} <span style={{ fontSize: 16 }}>&deg;C</span>
                        </div>
                        <div className="doctor-kpi-sub">{fmtDate(kpis.lastTemperatureReadingAt)}</div>
                    </div>
                )}

                {/* Total readings */}
                <div className="doctor-kpi-card">
                    <div className="doctor-kpi-icon">&#128202;</div>
                    <div className="doctor-kpi-label">Total Readings</div>
                    <div className="doctor-kpi-value">{kpis.totalReadingsCount.toLocaleString()}</div>
                    <div className="doctor-kpi-sub">In selected range</div>
                </div>

                {/* Patient count — only when showing multiple */}
                {!singlePatient && (
                    <div className="doctor-kpi-card">
                        <div className="doctor-kpi-icon">&#128104;&#8205;&#9877;&#65039;</div>
                        <div className="doctor-kpi-label">Patients</div>
                        <div className="doctor-kpi-value">{kpis.patientCount}</div>
                        <div className="doctor-kpi-sub">Assigned to you</div>
                    </div>
                )}
            </div>
        </div>
    );
}
