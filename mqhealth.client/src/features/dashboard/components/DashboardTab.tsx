import { useCallback, useState } from "react";
import { Navigate, NavLink, Route, Routes } from "react-router-dom";
import Toast from "../../../shared/components/Toast";
import DashboardHospitalsTable from "./DashboardHospitalsTable";
import DashboardDoctorsTable from "./DashboardDoctorsTable";
import DashboardDoctorDetailsPanel from "./DashboardDoctorDetailsPanel";
import DashboardPatientsTable from "./DashboardPatientsTable";
import DashboardPatientDetailsPanel from "./DashboardPatientDetailsPanel";

import dashboardStyles from "../styles/dashboard.module.css";
import { moduleClasses } from "../../../shared/utils/cx";

const cx = moduleClasses(dashboardStyles);

interface ToastState {
    message: string | null;
    type: "success" | "error";
}

const subTabs: Array<{ path: string; label: string }> = [
    { path: "/admin/dashboard/hospitals", label: "Hospitals" },
    { path: "/admin/dashboard/doctors", label: "Doctors" },
    { path: "/admin/dashboard/patients", label: "Patients" },
];

export default function DashboardTab() {
    const [toast, setToast] = useState<ToastState>({
        message: null,
        type: "success",
    });

    const showToast = useCallback(
        (message: string, type: "success" | "error") => {
            setToast({ message, type });
        },
        []
    );

    return (
        <div className={cx("dash-root")}>
            <Toast
                message={toast.message}
                type={toast.type}
                onClose={() =>
                    setToast((current) => ({ ...current, message: null }))
                }
            />

            <div className={cx("dash-subtabs scrollable-tabs")}>
                {subTabs.map((tab) => (
                    <NavLink
                        key={tab.path}
                        to={tab.path}
                        className={({ isActive }) =>
                        cx("dash-subtab-button", isActive && "active")
                    }
                    >
                        {tab.label}
                    </NavLink>
                ))}
            </div>

            <div className={cx("dash-content")}>
                <Routes>
                    <Route index element={<Navigate to="hospitals" replace />} />

                    <Route
                        path="hospitals"
                        element={<DashboardHospitalsTable onToast={showToast} />}
                    />

                    <Route
                        path="doctors"
                        element={<DashboardDoctorsTable onToast={showToast} />}
                    />

                    <Route
                        path="doctors/:doctorId"
                        element={<DashboardDoctorDetailsPanel onToast={showToast} />}
                    />

                    <Route
                        path="patients"
                        element={<DashboardPatientsTable onToast={showToast} />}
                    />

                    <Route
                        path="patients/:patientId"
                        element={<DashboardPatientDetailsPanel onToast={showToast} />}
                    />
                </Routes>
            </div>
        </div>
    );
}
