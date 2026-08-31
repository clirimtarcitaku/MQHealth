import { useCallback, useEffect, useState } from "react";
import {
    activateDevice,
    deactivateDevice,
    getDeviceById,
} from "../services/deviceService";
import type { MedicalDeviceDetail } from "../types/device.types";
import { deviceTypeToString } from "../types/device.types";
import DeviceFormModal from "./DeviceFormModal";
import AssignPatientModal from "./AssignPatientModal";

interface DeviceDetailsPanelProps {
    hospitalId: string;
    deviceId: string;
    onBack: () => void;
    onToast: (message: string, type: "success" | "error") => void;
}

function formatDate(value: string) {
    return new Date(value).toLocaleDateString();
}

export default function DeviceDetailsPanel({
    hospitalId,
    deviceId,
    onBack,
    onToast,
}: DeviceDetailsPanelProps) {
    const [device, setDevice] = useState<MedicalDeviceDetail | null>(null);
    const [loading, setLoading] = useState(false);
    const [actionLoading, setActionLoading] = useState(false);
    const [editOpen, setEditOpen] = useState(false);
    const [assignOpen, setAssignOpen] = useState(false);

    const loadDevice = useCallback(async () => {
        setLoading(true);

        try {
            const result = await getDeviceById(hospitalId, deviceId);
            setDevice(result);
        } catch {
            onToast("Failed to load device details.", "error");
        } finally {
            setLoading(false);
        }
    }, [hospitalId, deviceId, onToast]);

    useEffect(() => {
        loadDevice();
    }, [loadDevice]);

    async function handleToggleActive() {
        if (!device) {
            return;
        }

        setActionLoading(true);

        const result = device.isActive
            ? await deactivateDevice(hospitalId, device.id)
            : await activateDevice(hospitalId, device.id);

        setActionLoading(false);

        if (result.success) {
            onToast(result.message, "success");
            await loadDevice();
        } else {
            onToast(result.message, "error");
        }
    }

    if (loading && !device) {
        return (
            <div className="device-details-panel">
                <button
                    type="button"
                    className="secondary-button"
                    onClick={onBack}
                >
                    ← Back to devices
                </button>

                <p className="loading-text">Loading device details...</p>
            </div>
        );
    }

    if (!device) {
        return (
            <div className="device-details-panel">
                <button
                    type="button"
                    className="secondary-button"
                    onClick={onBack}
                >
                    ← Back to devices
                </button>

                <div className="empty-state">
                    <h3>Device not found</h3>
                    <p>Could not load the selected device.</p>
                </div>
            </div>
        );
    }

    return (
        <div className="device-details-panel">
            {editOpen && (
                <DeviceFormModal
                    open={editOpen}
                    hospitalId={hospitalId}
                    device={device}
                    onClose={() => setEditOpen(false)}
                    onSaved={(message) => {
                        setEditOpen(false);
                        onToast(message, "success");
                        void loadDevice();
                    }}
                    onError={(message) => onToast(message, "error")}
                />
            )}

            {assignOpen && (
                <AssignPatientModal
                    open={assignOpen}
                    hospitalId={hospitalId}
                    device={device}
                    onClose={() => setAssignOpen(false)}
                    onSaved={(message) => {
                        setAssignOpen(false);
                        onToast(message, "success");
                        void loadDevice();
                    }}
                    onError={(message) => onToast(message, "error")}
                />
            )}

            <div className="device-details-topbar">
                <button
                    type="button"
                    className="secondary-button"
                    onClick={onBack}
                >
                    ← Back to devices
                </button>

                <div className="device-details-topbar-actions">
                    <button
                        type="button"
                        className={
                            device.isActive
                                ? "danger-button"
                                : "primary-button"
                        }
                        onClick={handleToggleActive}
                        disabled={actionLoading}
                    >
                        {actionLoading
                            ? "Saving..."
                            : device.isActive
                                ? "Deactivate"
                                : "Activate"}
                    </button>

                    <button
                        type="button"
                        className="primary-button"
                        onClick={() => setAssignOpen(true)}
                    >
                        Assign Patient
                    </button>

                    <button
                        type="button"
                        className="primary-button"
                        onClick={() => setEditOpen(true)}
                    >
                        Edit Device
                    </button>
                </div>
            </div>

            <div className="device-details-header-card">
                <div>
                    <h2>
                        {device.name
                            ? device.name
                            : device.deviceIdentifier}
                    </h2>

                    <p>{deviceTypeToString(device.deviceType)}</p>
                </div>

                <div className="device-details-meta">
                    <span>
                        <strong>Identifier:</strong>{" "}
                        {device.deviceIdentifier}
                    </span>

                    <span>
                        <strong>Type:</strong>{" "}
                        {deviceTypeToString(device.deviceType)}
                    </span>

                    <span>
                        <strong>Patient:</strong>{" "}
                        {device.patientName ? (
                            <span>{device.patientName}</span>
                        ) : (
                            <span style={{ color: "#94a3b8" }}>Not assigned</span>
                        )}
                    </span>

                    <span>
                        <strong>Status:</strong>{" "}
                        <span
                            className={`badge ${device.isActive ? "success" : "danger"}`}
                        >
                            {device.isActive ? "Active" : "Inactive"}
                        </span>
                    </span>

                    <span>
                        <strong>Created:</strong>{" "}
                        {formatDate(device.createdAt)}
                    </span>

                    <span>
                        <strong>Updated:</strong>{" "}
                        {formatDate(device.updatedAt)}
                    </span>
                </div>
            </div>

            <div className="device-metric-card">
                <div className="device-metric-icon">📊</div>

                <div>
                    <h4>{device.healthMetricReadingsCount.toLocaleString()}</h4>
                    <p>Health metric readings recorded</p>
                </div>
            </div>
        </div>
    );
}
