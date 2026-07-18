import { useState } from "react";
import PatientGroupView from "./PatientGroupView";

type MainTab = "current" | "all";

export default function DoctorDashboard() {
    const [tab, setTab] = useState<MainTab>("current");

    return (
        <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
            {/* Main tab switcher */}
            <div className="doctor-main-tabs">
                <button
                    type="button"
                    className={`doctor-main-tab-btn${tab === "current" ? " active" : ""}`}
                    onClick={() => setTab("current")}
                >
                    My Current Patients
                </button>
                <button
                    type="button"
                    className={`doctor-main-tab-btn${tab === "all" ? " active" : ""}`}
                    onClick={() => setTab("all")}
                >
                    All Patients
                </button>
            </div>

            {/* Content — key forces full remount on tab switch */}
            {tab === "current" && <PatientGroupView key="current" activeOnly={true} />}
            {tab === "all"     && <PatientGroupView key="all"     activeOnly={false} />}
        </div>
    );
}
