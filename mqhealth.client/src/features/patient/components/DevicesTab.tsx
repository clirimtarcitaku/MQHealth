import { useCallback, useEffect, useState } from "react";
import { getPatientDevices } from "../services/patientMetricsService";
import type { PatientDevice } from "../types/patient.types";
import DeviceMetricsPanel from "./DeviceMetricsPanel";
import Toast from "../../../shared/components/Toast";

export default function DevicesTab() {
    const [devices, setDevices] = useState<PatientDevice[]>([]);
    const [isLoading, setIsLoading] = useState(false);
    const [toastMessage, setToastMessage] = useState("");
    const [toastType, setToastType] = useState<"success" | "error">("success");
    const [selectedDeviceId, setSelectedDeviceId] = useState<string | null>(null);
    const [selectedDeviceName, setSelectedDeviceName] = useState<string>("");

    const showToast = useCallback((message: string, type: "success" | "error") => {
        setToastMessage(message);
        setToastType(type);
        setTimeout(() => setToastMessage(""), 3000);
    }, []);

    const loadDevices = useCallback(async () => {
        setIsLoading(true);
        try {
            const response = await getPatientDevices();

            if (response.success && response.data) {
                setDevices(response.data);
            } else {
                showToast(response.message || "Failed to load devices", "error");
                setDevices([]);
            }
        } catch (error) {
            showToast("Error loading devices", "error");
            setDevices([]);
        } finally {
            setIsLoading(false);
        }
    }, [showToast]);

    useEffect(() => {
        loadDevices();
    }, [loadDevices]);

    const handleDeviceClick = (device: PatientDevice) => {
        setSelectedDeviceId(device.id);
        setSelectedDeviceName(device.name || device.deviceIdentifier);
    };

    const handleBackFromMetrics = () => {
        setSelectedDeviceId(null);
        setSelectedDeviceName("");
    };

    if (selectedDeviceId) {
        return (
            <DeviceMetricsPanel
                deviceId={selectedDeviceId}
                deviceName={selectedDeviceName}
                onBack={handleBackFromMetrics}
            />
        );
    }

    return (
        <div className="devices-tab-container">
            {isLoading ? (
                <div className="empty-state">Loading devices...</div>
            ) : devices.length === 0 ? (
                <div className="empty-state">No devices assigned</div>
            ) : (
                <div className="devices-grid">
                    {devices.map((device) => (
                        <div
                            key={device.id}
                            className="device-card clickable"
                            onClick={() => handleDeviceClick(device)}
                            role="button"
                            tabIndex={0}
                        >
                            <div className="device-card-header">
                                <div className="device-name">
                                    {device.name || device.deviceIdentifier}
                                </div>
                                <div
                                    className={`device-status ${
                                        device.isActive ? "active" : "inactive"
                                    }`}
                                >
                                    {device.isActive ? "Active" : "Inactive"}
                                </div>
                            </div>

                            <div className="device-card-body">
                                <div className="device-info-grid">
                                    <div className="info-item">
                                        <span className="label">Device Type</span>
                                        <span className="value">{device.deviceType}</span>
                                    </div>
                                    <div className="info-item">
                                        <span className="label">Device ID</span>
                                        <span className="value small">
                                            {device.deviceIdentifier}
                                        </span>
                                    </div>
                                </div>

                                <div className="metrics-summary">
                                    {device.lastHeartRateBpm !== null &&
                                    device.lastHeartRateBpm !== undefined ? (
                                        <div className="metric-item">
                                            <span className="metric-label">
                                                Last Heart Rate
                                            </span>
                                            <span className="metric-value">
                                                {device.lastHeartRateBpm} BPM
                                            </span>
                                        </div>
                                    ) : null}

                                    {device.lastBodyTemperatureCelsius !== null &&
                                    device.lastBodyTemperatureCelsius !== undefined ? (
                                        <div className="metric-item">
                                            <span className="metric-label">
                                                Last Temperature
                                            </span>
                                            <span className="metric-value">
                                                {device.lastBodyTemperatureCelsius.toFixed(
                                                    2
                                                )}{" "}
                                                °C
                                            </span>
                                        </div>
                                    ) : null}
                                </div>

                                <div className="device-card-footer">
                                    <span className="reading-count">
                                        {device.totalReadingsCount} readings
                                    </span>
                                    {device.lastReadingAtUtc && (
                                        <span className="last-reading">
                                            Last:{" "}
                                            {new Date(
                                                device.lastReadingAtUtc
                                            ).toLocaleString()}
                                        </span>
                                    )}
                                </div>
                            </div>

                            <div className="device-card-hover">
                                <span>View Details →</span>
                            </div>
                        </div>
                    ))}
                </div>
            )}

            {toastMessage && (
                <Toast message={toastMessage} type={toastType} />
            )}
        </div>
    );
}
