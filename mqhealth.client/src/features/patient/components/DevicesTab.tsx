import { useNavigate, useParams } from "react-router-dom";
import { usePatientDevices } from "../services/patientQueries";
import QueryErrorToast from "../../../shared/components/QueryErrorToast";
import type { PatientDevice } from "../types/patient.types";
import DeviceMetricsPanel from "./DeviceMetricsPanel";

import patientDashboardStyles from "../styles/patient-dashboard.module.css";
import { moduleClasses } from "../../../shared/utils/cx";

const cx = moduleClasses(patientDashboardStyles);

export default function DevicesTab() {
    const navigate = useNavigate();

    // The selected device is part of the URL: /patient/devices/:deviceId
    const { deviceId: selectedDeviceId } = useParams();

    const devicesQuery = usePatientDevices();
    const devices: PatientDevice[] = devicesQuery.data ?? [];
    const isLoading = devicesQuery.isFetching;

    const selectedDevice = devices.find((d) => d.id === selectedDeviceId);
    const selectedDeviceName = selectedDevice
        ? selectedDevice.name || selectedDevice.deviceIdentifier
        : "";

    const handleDeviceClick = (device: PatientDevice) => {
        navigate(`/patient/devices/${device.id}`);
    };

    const handleBackFromMetrics = () => {
        navigate("/patient/devices");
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
        <div className={cx("devices-tab-container")}>
            {isLoading && devices.length === 0 ? (
                <div className={cx("empty-state")}>Loading devices...</div>
            ) : devices.length === 0 ? (
                <div className={cx("empty-state")}>No devices assigned</div>
            ) : (
                <div className={cx("devices-grid")} data-refreshing={isLoading || undefined}>
                    {devices.map((device) => (
                        <div
                            key={device.id}
                            className={cx("device-card clickable")}
                            onClick={() => handleDeviceClick(device)}
                            role="button"
                            tabIndex={0}
                        >
                            <div className={cx("device-card-header")}>
                                <div className={cx("device-name")}>
                                    {device.name || device.deviceIdentifier}
                                </div>
                                <div
                                    className={cx(`device-status ${
                                        device.isActive ? "active" : "inactive"
                                    }`)}
                                >
                                    {device.isActive ? "Active" : "Inactive"}
                                </div>
                            </div>

                            <div className={cx("device-card-body")}>
                                <div className={cx("device-info-grid")}>
                                    <div className={cx("info-item")}>
                                        <span className={cx("label")}>Device Type</span>
                                        <span className={cx("value")}>{device.deviceType}</span>
                                    </div>
                                    <div className={cx("info-item")}>
                                        <span className={cx("label")}>Device ID</span>
                                        <span className={cx("value small")}>
                                            {device.deviceIdentifier}
                                        </span>
                                    </div>
                                </div>

                                <div className={cx("metrics-summary")}>
                                    {device.lastHeartRateBpm !== null &&
                                    device.lastHeartRateBpm !== undefined ? (
                                        <div className={cx("metric-item")}>
                                            <span className={cx("metric-label")}>
                                                Last Heart Rate
                                            </span>
                                            <span className={cx("metric-value")}>
                                                {device.lastHeartRateBpm} BPM
                                            </span>
                                        </div>
                                    ) : null}

                                    {device.lastBodyTemperatureCelsius !== null &&
                                    device.lastBodyTemperatureCelsius !== undefined ? (
                                        <div className={cx("metric-item")}>
                                            <span className={cx("metric-label")}>
                                                Last Temperature
                                            </span>
                                            <span className={cx("metric-value")}>
                                                {device.lastBodyTemperatureCelsius.toFixed(
                                                    2
                                                )}{" "}
                                                °C
                                            </span>
                                        </div>
                                    ) : null}
                                </div>

                                <div className={cx("device-card-footer")}>
                                    <span className={cx("reading-count")}>
                                        {device.totalReadingsCount} readings
                                    </span>
                                    {device.lastReadingAtUtc && (
                                        <span className={cx("last-reading")}>
                                            Last:{" "}
                                            {new Date(
                                                device.lastReadingAtUtc
                                            ).toLocaleString()}
                                        </span>
                                    )}
                                </div>
                            </div>

                            <div className={cx("device-card-hover")}>
                                <span>View Details →</span>
                            </div>
                        </div>
                    ))}
                </div>
            )}

            <QueryErrorToast error={devicesQuery.error} />
        </div>
    );
}
