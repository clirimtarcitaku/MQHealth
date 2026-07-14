import { useCallback, useState } from "react";
import Toast from "../../../shared/components/Toast";
import DevicesTable from "./DevicesTable";

import "../../users/styles/users.css";
import "../styles/devices.css";

export default function DeviceControlTab() {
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
            setToast({
                message,
                type,
            });
        },
        []
    );

    return (
        <div className="device-control-tab">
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

            <div className="section-header">
                <div>
                    <h3>Medical Devices</h3>

                    <p>
                        Manage medical devices. Select a hospital and click a
                        device to view details and configuration.
                    </p>
                </div>
            </div>

            <DevicesTable
                onDeviceSelected={setSelectedDeviceId}
                onToast={showToast}
            />
        </div>
    );
}
