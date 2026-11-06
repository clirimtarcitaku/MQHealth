import type { DoctorKpis } from "../types/doctor-dashboard.types";

import doctorDashboardStyles from "../styles/doctor-dashboard.module.css";
import { moduleClasses } from "../../../shared/utils/cx";

const cx = moduleClasses(doctorDashboardStyles);

interface Props {
    kpis: DoctorKpis;
    singlePatient: boolean;
    isLoading: boolean;
}

function fmt(v?: number | null, decimals = 1): string {
    if (v == null) return "-";
    return Number(v).toFixed(decimals);
}

function fmtDate(s?: string | null): string {
    if (!s) return "-";
    return new Date(s).toLocaleString(undefined, {
        month: "short", day: "numeric",
        hour: "2-digit", minute: "2-digit",
    });
}

export default function DoctorKpisPanel({ kpis, singlePatient, isLoading }: Props) {
    if (isLoading) {
        return <div className={cx("doctor-empty")}>Loading KPIs...</div>;
    }

    if (kpis.totalReadingsCount === 0 && !kpis.liveHeartRateBpm && !kpis.liveBodyTemperatureCelsius) {
        return (
            <div className={cx("doctor-empty")}>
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
            {/* Live state - only when single patient selected */}
            {singlePatient && (kpis.liveHeartRateBpm != null || kpis.liveBodyTemperatureCelsius != null) && (
                <>
                    <div style={{ marginBottom: 10, display: "flex", alignItems: "center", gap: 8 }}>
                        <span style={{ fontSize: 12, fontWeight: 700, color: "var(--primary-text)", textTransform: "uppercase", letterSpacing: "0.5px" }}>
                            Latest State
                        </span>
                        <span style={{ fontSize: 11, color: "var(--muted)" }}>
                            {fmtDate(kpis.liveMeasuredAt)}
                        </span>
                    </div>
                    <div className={cx("doctor-kpis-grid")} style={{ marginBottom: 28 }}>
                        {kpis.liveHeartRateBpm != null && (
                            <div className={cx("doctor-kpi-card live")}>
                                <div className={cx("doctor-kpi-icon")}>&#10084;&#65039;</div>
                                <div className={cx("doctor-kpi-label")}>Latest Heart Rate</div>
                                <div className={cx("doctor-kpi-value live-value")}>
                                    {kpis.liveHeartRateBpm} <span className={cx("kpi-unit")}>BPM</span>
                                </div>
                                <div className={cx("doctor-kpi-sub")}>Current reading</div>
                            </div>
                        )}
                        {kpis.liveBodyTemperatureCelsius != null && (
                            <div className={cx("doctor-kpi-card live")}>
                                <div className={cx("doctor-kpi-icon")}>&#127777;&#65039;</div>
                                <div className={cx("doctor-kpi-label")}>Latest Temperature</div>
                                <div className={cx("doctor-kpi-value live-value")}>
                                    {fmt(kpis.liveBodyTemperatureCelsius)} <span className={cx("kpi-unit")}>&deg;C</span>
                                </div>
                                <div className={cx("doctor-kpi-sub")}>Current reading</div>
                            </div>
                        )}
                    </div>
                </>
            )}

            {/* Aggregate KPIs */}
            <div className={cx("doctor-kpis-grid")}>
                {/* Heart rate average */}
                {hasHeartRate && (
                    <div className={cx("doctor-kpi-card")}>
                        <div className={cx("doctor-kpi-icon")}>&#128147;</div>
                        <div className={cx("doctor-kpi-label")}>Avg Heart Rate</div>
                        <div className={cx("doctor-kpi-value")}>
                            {fmt(kpis.averageHeartRateBpm, 0)} <span className={cx("kpi-unit")}>BPM</span>
                        </div>
                        {(kpis.minHeartRateBpm != null || kpis.maxHeartRateBpm != null) && (
                            <div className={cx("doctor-kpi-range")}>
                                <span>Min {kpis.minHeartRateBpm ?? "-"}</span>
                                <span>Max {kpis.maxHeartRateBpm ?? "-"}</span>
                            </div>
                        )}
                    </div>
                )}

                {/* Temperature average */}
                {hasTemperature && (
                    <div className={cx("doctor-kpi-card")}>
                        <div className={cx("doctor-kpi-icon")}>&#129668;</div>
                        <div className={cx("doctor-kpi-label")}>Avg Temperature</div>
                        <div className={cx("doctor-kpi-value")}>
                            {fmt(kpis.averageBodyTemperatureCelsius)} <span className={cx("kpi-unit")}>&deg;C</span>
                        </div>
                        {(kpis.minBodyTemperatureCelsius != null || kpis.maxBodyTemperatureCelsius != null) && (
                            <div className={cx("doctor-kpi-range")}>
                                <span>Min {fmt(kpis.minBodyTemperatureCelsius)}</span>
                                <span>Max {fmt(kpis.maxBodyTemperatureCelsius)}</span>
                            </div>
                        )}
                    </div>
                )}

                {/* Last heart rate */}
                {hasLastHeartRate && (
                    <div className={cx("doctor-kpi-card highlight")}>
                        <div className={cx("doctor-kpi-icon")}>&#128337;</div>
                        <div className={cx("doctor-kpi-label")}>Last Heart Rate</div>
                        <div className={cx("doctor-kpi-value")}>
                            {kpis.lastHeartRateBpm} <span className={cx("kpi-unit")}>BPM</span>
                        </div>
                        <div className={cx("doctor-kpi-sub")}>{fmtDate(kpis.lastHeartRateReadingAt)}</div>
                    </div>
                )}

                {/* Last temperature */}
                {hasLastTemperature && (
                    <div className={cx("doctor-kpi-card highlight")}>
                        <div className={cx("doctor-kpi-icon")}>&#128197;</div>
                        <div className={cx("doctor-kpi-label")}>Last Temperature</div>
                        <div className={cx("doctor-kpi-value")}>
                            {fmt(kpis.lastBodyTemperatureCelsius)} <span className={cx("kpi-unit")}>&deg;C</span>
                        </div>
                        <div className={cx("doctor-kpi-sub")}>{fmtDate(kpis.lastTemperatureReadingAt)}</div>
                    </div>
                )}

                {/* Total readings */}
                <div className={cx("doctor-kpi-card")}>
                    <div className={cx("doctor-kpi-icon")}>&#128202;</div>
                    <div className={cx("doctor-kpi-label")}>Total Readings</div>
                    <div className={cx("doctor-kpi-value")}>{kpis.totalReadingsCount.toLocaleString()}</div>
                    <div className={cx("doctor-kpi-sub")}>In selected range</div>
                </div>

                {/* Patient count - only when showing multiple */}
                {!singlePatient && (
                    <div className={cx("doctor-kpi-card")}>
                        <div className={cx("doctor-kpi-icon")}>&#128104;&#8205;&#9877;&#65039;</div>
                        <div className={cx("doctor-kpi-label")}>Patients</div>
                        <div className={cx("doctor-kpi-value")}>{kpis.patientCount}</div>
                        <div className={cx("doctor-kpi-sub")}>Assigned to you</div>
                    </div>
                )}
            </div>
        </div>
    );
}
