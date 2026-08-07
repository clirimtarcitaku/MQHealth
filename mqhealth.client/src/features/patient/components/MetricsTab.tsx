import { useState } from "react";
import AllMetricsView from "./AllMetricsView";
import KpisView from "./KpisView";

type MetricsSubTab = "all" | "kpis";

interface MetricsTabProps {
    onShowDeviceMetrics?: (deviceId: string, deviceName: string) => void;
}

export default function MetricsTab({
    onShowDeviceMetrics,
}: MetricsTabProps) {
    const [activeSubTab, setActiveSubTab] = useState<MetricsSubTab>("all");

    return (
        <div className="metrics-tab-container">
            {/* Sub-tab Navigation */}
            <div className="subtab-navigation scrollable-tabs">
                <button
                    className={`subtab-button ${activeSubTab === "all" ? "active" : ""}`}
                    onClick={() => setActiveSubTab("all")}
                >
                    All Metrics
                </button>
                <button
                    className={`subtab-button ${activeSubTab === "kpis" ? "active" : ""}`}
                    onClick={() => setActiveSubTab("kpis")}
                >
                    KPIs & Analysis
                </button>
            </div>

            {/* Sub-tab Content */}
            <div className="subtab-content">
                {activeSubTab === "all" && (
                    <AllMetricsView onShowDeviceMetrics={onShowDeviceMetrics} />
                )}
                {activeSubTab === "kpis" && <KpisView />}
            </div>
        </div>
    );
}
