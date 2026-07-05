import {
    useCallback,
    useState,
} from "react";
import Toast from "../../../shared/components/Toast";
import HospitalDetailsPanel from "./HospitalDetailsPanel";
import HospitalsTable from "./HospitalsTable";

import "../../users/styles/users.css";
import "../styles/hospitals.css";

export default function HospitalControlTab() {
    const [selectedHospitalId, setSelectedHospitalId] =
        useState<string | null>(null);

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
        <div className="hospital-control-tab">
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

            {!selectedHospitalId ? (
                <>
                    <div className="section-header">
                        <div>
                            <h3>Hospital Control</h3>

                            <p>
                                Manage hospitals. Click a hospital to view
                                configuration and rooms.
                            </p>
                        </div>
                    </div>

                    <HospitalsTable
                        onHospitalSelected={setSelectedHospitalId}
                        onToast={showToast}
                    />
                </>
            ) : (
                <HospitalDetailsPanel
                    hospitalId={selectedHospitalId}
                    onBack={() => setSelectedHospitalId(null)}
                    onToast={showToast}
                />
            )}
        </div>
    );
}