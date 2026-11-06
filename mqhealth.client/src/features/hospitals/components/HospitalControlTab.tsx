import {
    useCallback,
    useState,
} from "react";
import { Route, Routes, useNavigate } from "react-router-dom";
import Toast from "../../../shared/components/Toast";
import HospitalDetailsPanel from "./HospitalDetailsPanel";
import HospitalsTable from "./HospitalsTable";

import hospitalsStyles from "../styles/hospitals.module.css";
import adminStyles from "../../admin/styles/admin.module.css";
import { moduleClasses } from "../../../shared/utils/cx";

const cx = moduleClasses(hospitalsStyles, adminStyles);

export default function HospitalControlTab() {
    const navigate = useNavigate();

    const [toast, setToast] = useState<{
        message: string | null;
        type: "success" | "error";
    }>({
        message: null,
        type: "success",
    });

    const showToast = useCallback((
        message: string,
        type: "success" | "error"
    ) => {
        setToast({
            message,
            type,
        });
    }, []);

    return (
        <div className={cx("hospital-control-tab")}>
            <Toast
                message={toast.message}
                type={toast.type}
                onClose={() =>
                    setToast((current) => ({
                        ...current,
                        message: null,
                    }))
                }
            />

            <Routes>
                <Route
                    index
                    element={
                        <>
                            <div className={cx("section-header")}>
                                <div>
                                    <h3>Hospital Control</h3>

                                    <p>
                                        Manage hospitals. Click a hospital to view
                                        configuration and rooms.
                                    </p>
                                </div>
                            </div>

                            <HospitalsTable
                                onHospitalSelected={(hospitalId) =>
                                    navigate(`/admin/hospitals/${hospitalId}`)
                                }
                                onToast={showToast}
                            />
                        </>
                    }
                />

                <Route
                    path=":hospitalId/*"
                    element={<HospitalDetailsPanel onToast={showToast} />}
                />
            </Routes>
        </div>
    );
}
