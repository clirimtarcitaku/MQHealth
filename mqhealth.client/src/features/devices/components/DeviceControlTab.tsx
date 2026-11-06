import { useCallback, useState } from "react";
import Toast from "../../../shared/components/Toast";
import DeviceDetailsPanel from "./DeviceDetailsPanel";
import DevicesTable from "./DevicesTable";

import devicesStyles from "../styles/devices.module.css";
import { moduleClasses } from "../../../shared/utils/cx";

const cx = moduleClasses(devicesStyles);

export default function DeviceControlTab() {
    const [selectedHospitalId, setSelectedHospitalId] = useState<string>("");
    const [selectedDeviceId, setSelectedDeviceId] = useState<string | null>(
        null
    );

    const [toast, setToast] = useState<{
        message: string | null;
        type: "success" | "error";
    }>({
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
        <div className={cx("device-control-tab")}>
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

            {selectedDeviceId ? (
                <DeviceDetailsPanel
                    hospitalId={selectedHospitalId}
                    deviceId={selectedDeviceId}
                    onBack={() => setSelectedDeviceId(null)}
                    onToast={showToast}
                />
            ) : (
                <DevicesTable
                    selectedHospitalId={selectedHospitalId}
                    onHospitalChange={setSelectedHospitalId}
                    onDeviceSelected={setSelectedDeviceId}
                    onToast={showToast}
                />
            )}
        </div>
    );
}
