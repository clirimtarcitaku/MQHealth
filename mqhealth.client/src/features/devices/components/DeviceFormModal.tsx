import { useState } from "react";
import { createDevice } from "../services/deviceService";
import type { CreateDeviceRequest, DeviceTypeEnum } from "../types/device.types";
import { DeviceTypeEnum as DTE } from "../types/device.types";

interface DeviceFormModalProps {
    open: boolean;
    hospitalId: string;
    onClose: () => void;
    onSuccess: () => void;
    onError: (message: string) => void;
}

const DEVICE_TYPES = [
    { value: DTE.GenericSensor, label: "Generic Sensor" },
    { value: DTE.SmartWatch, label: "Smart Watch" },
    { value: DTE.Thermometer, label: "Thermometer" },
    { value: DTE.HeartRateSensor, label: "Heart Rate Sensor" },
    { value: DTE.PulseOximeter, label: "Pulse Oximeter" },
    { value: DTE.BloodPressureMonitor, label: "Blood Pressure Monitor" },
    { value: DTE.ECGMonitor, label: "ECG Monitor" },
    { value: DTE.BedsideMonitor, label: "Bedside Monitor" },
];

export default function DeviceFormModal({
    open,
    hospitalId,
    onClose,
    onSuccess,
    onError,
}: DeviceFormModalProps) {
    const [loading, setLoading] = useState(false);
    const [formData, setFormData] = useState<CreateDeviceRequest>({
        deviceIdentifier: "",
        name: "",
        deviceType: DTE.GenericSensor,
        patientProfileId: null,
        isActive: true,
    });

    const [errors, setErrors] = useState<Record<string, string>>({});

    async function handleSubmit(e: React.FormEvent) {
        e.preventDefault();
        setErrors({});
        setLoading(true);

        const result = await createDevice(hospitalId, formData);

        if (result.success) {
            setFormData({
                deviceIdentifier: "",
                name: "",
                deviceType: DTE.GenericSensor,
                patientProfileId: null,
                isActive: true,
            });
            onSuccess();
        } else {
            onError(result.message);
            if (result.errors?.length) {
                const newErrors: Record<string, string> = {};
                result.errors.forEach((error) => {
                    newErrors.general = error;
                });
                setErrors(newErrors);
            }
        }

        setLoading(false);
    }

    if (!open) return null;

    return (
        <div className="modal-overlay" onClick={onClose}>
            <div className="modal" onClick={(e) => e.stopPropagation()}>
                <div className="modal-header">
                    <h2>Create New Device</h2>
                    <button
                        type="button"
                        onClick={onClose}
                        className="btn-close"
                    >
                        ×
                    </button>
                </div>

                <form onSubmit={handleSubmit} className="modal-content">
                    {errors.general && (
                        <div className="error-message">{errors.general}</div>
                    )}

                    <div className="form-group">
                        <label htmlFor="deviceIdentifier">
                            Device Identifier *
                        </label>
                        <input
                            id="deviceIdentifier"
                            type="text"
                            required
                            maxLength={100}
                            value={formData.deviceIdentifier}
                            onChange={(e) =>
                                setFormData((current) => ({
                                    ...current,
                                    deviceIdentifier: e.target.value,
                                }))
                            }
                            className="form-input"
                        />
                    </div>

                    <div className="form-group">
                        <label htmlFor="name">Device Name</label>
                        <input
                            id="name"
                            type="text"
                            maxLength={200}
                            value={formData.name || ""}
                            onChange={(e) =>
                                setFormData((current) => ({
                                    ...current,
                                    name: e.target.value || null,
                                }))
                            }
                            className="form-input"
                        />
                    </div>

                    <div className="form-group">
                        <label htmlFor="deviceType">Device Type *</label>
                        <select
                            id="deviceType"
                            required
                            value={formData.deviceType}
                            onChange={(e) =>
                                setFormData((current) => ({
                                    ...current,
                                    deviceType: parseInt(e.target.value) as DeviceTypeEnum,
                                }))
                            }
                            className="form-select"
                        >
                            {DEVICE_TYPES.map((type) => (
                                <option key={type.value} value={type.value}>
                                    {type.label}
                                </option>
                            ))}
                        </select>
                    </div>

                    <div className="form-group">
                        <label htmlFor="isActive">
                            <input
                                id="isActive"
                                type="checkbox"
                                checked={formData.isActive}
                                onChange={(e) =>
                                    setFormData((current) => ({
                                        ...current,
                                        isActive: e.target.checked,
                                    }))
                                }
                            />
                            Active
                        </label>
                    </div>

                    <div className="modal-footer">
                        <button
                            type="button"
                            onClick={onClose}
                            className="btn-secondary"
                            disabled={loading}
                        >
                            Cancel
                        </button>

                        <button
                            type="submit"
                            className="btn-primary"
                            disabled={loading}
                        >
                            {loading ? "Creating..." : "Create Device"}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
}
