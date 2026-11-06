import { Navigate, NavLink, Route, Routes } from "react-router-dom";
import CareAssignmentsView from "./CareAssignmentsView";

import doctorDashboardStyles from "../styles/doctor-dashboard.module.css";
import { moduleClasses } from "../../../shared/utils/cx";

const cx = moduleClasses(doctorDashboardStyles);

const tabClass = ({ isActive }: { isActive: boolean }) =>
    cx(`doctor-main-tab-btn${isActive ? " active" : ""}`);

export default function DoctorDashboard() {
    return (
        <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
            <nav className={cx("doctor-main-tabs")} aria-label="Patients">
                <NavLink to="/doctor/current" className={tabClass}>
                    My Current Patients
                </NavLink>
                <NavLink to="/doctor/all" className={tabClass}>
                    All Patients
                </NavLink>
            </nav>

            {/* key forces a full remount when switching lists */}
            <Routes>
                <Route index element={<Navigate to="current" replace />} />
                <Route
                    path="current/:assignmentId?"
                    element={<CareAssignmentsView key="current" activeOnly={true} />}
                />
                <Route
                    path="all/:assignmentId?"
                    element={<CareAssignmentsView key="all" activeOnly={false} />}
                />
                <Route path="*" element={<Navigate to="current" replace />} />
            </Routes>
        </div>
    );
}
