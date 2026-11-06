import { useState } from "react";
import AllMetricsView from "./AllMetricsView";
import KpisView from "./KpisView";

import patientDashboardStyles from "../styles/patient-dashboard.module.css";
import { moduleClasses } from "../../../shared/utils/cx";

const cx = moduleClasses(patientDashboardStyles);

type MetricsSubTab = "all" | "kpis";

interface MetricsTabProps {
    onShowDeviceMetrics?: (deviceId: string, deviceName: string) => void;
}

export default function MetricsTab({
    onShowDeviceMetrics,
}: MetricsTabProps) {
    const [activeSubTab, setActiveSubTab] = useState<MetricsSubTab>("all");

    return (
        <div className={cx("metrics-tab-container")}>
            {/* Sub-tab Navigation */}
            <div className={cx("subtab-navigation scrollable-tabs")}>
                <button
                    className={cx(`subtab-button ${activeSubTab === "all" ? "active" : ""}`)}
                    onClick={() => setActiveSubTab("all")}
                >
                    All Metrics
                </button>
                <button
                    className={cx(`subtab-button ${activeSubTab === "kpis" ? "active" : ""}`)}
                    onClick={() => setActiveSubTab("kpis")}
                >
                    KPIs & Analysis
                </button>
            </div>

            {/* Sub-tab Content */}
            <div className={cx("subtab-content")}>
                {activeSubTab === "all" && (
                    <AllMetricsView onShowDeviceMetrics={onShowDeviceMetrics} />
                )}
                {activeSubTab === "kpis" && <KpisView />}
            </div>
        </div>
    );
}
