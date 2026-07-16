import { useState } from "react";
import type { FormEvent } from "react";
import { createDevice, updateDevice } from "../services/deviceService";
import type {
    CreateDeviceRequest,
    MedicalDeviceDetail,
    UpdateDeviceRequest,
} from "../types/device.types";
import { DeviceTypeEnum } from "../types/device.types";
import { DEVICE_TYPE_OPTIONS } from "../constants/deviceConstants";

interface DeviceFormModalProps {
    open: boolean;
    hospitalId: string;
    device?: MedicalDeviceDetail | null;
    onClose: () => void;
    onSaved: (message: string, device?: MedicalDeviceDetail) => void;
    onError: (message: string) => void;
}

interface DeviceFormState {
    deviceIdentifier: string;
    name: string;
    deviceType: DeviceTypeEnum;
    patientProfileId: string;
    isActive: boolean;
}

function emptyToNull(value: string): string | null {
    const trimmed = value.trim();
    return trimmed ? trimmed : null;
}

function getInitialForm(device?: MedicalDeviceDetail | null): DeviceFormState {
    if (!device) {
        return {
            deviceIdentifier: "",
            name: "",
            deviceType: DeviceTypeEnum.GenericSensor,
            patientProfileId: "",
            isActive: true,
        };
    }

    return {
        deviceIdentifier: device.deviceIdentifier,
        name: device.name ?? "",
        deviceType: device.deviceType,
        patientProfileId: device.patientProfileId ?? "",
        isActive: device.isActive,
    };
}

export default function DeviceFormModal({
    open,
    hospitalId,
    device,
    onClose,
    onSaved,
    onError,
}: DeviceFormModalProps) {
    const [form, setForm] = useState<DeviceFormState>(() =>
        getInitialForm(device)
    );

    const [saving, setSaving] = useState(false);

    const isEdit = Boolean(device);

    function updateField<K extends keyof DeviceFormState>(
        key: K,
        value: DeviceFormState[K]
    ) {
        setForm((current) => ({ ...current, [key]: value }));
    }

    async function handleSubmit(event: FormEvent) {
        event.preventDefault();

        if (!form.deviceIdentifier.trim()) {
            onError("Device identifier is required.");
            return;
        }

        setSaving(true);

        let result;

        if (isEdit && device) {
            const request: UpdateDeviceRequest = {
                name: emptyToNull(form.name),
                deviceType: form.deviceType,
                patientProfileId: emptyToNull(form.patientProfileId),
                isActive: form.isActive,
            };

            result = await updateDevice(hospitalId, device.id, request);
        } else {
            const request: CreateDeviceRequest = {
                deviceIdentifier: form.deviceIdentifier.trim(),
                name: emptyToNull(form.name),
                deviceType: form.deviceType,
                patientProfileId: emptyToNull(form.patientProfileId),
                isActive: form.isActive,
            };

            result = await createDevice(hospitalId, request);
        }

        setSaving(false);

        if (!result.success) {
            onError(result.message);
            return;
        }

        onSaved(result.message, result.data ?? undefined);
    }

    if (!open) {
        return null;
    }

    return (
        <div className="entity-modal-backdrop">
            <div className="entity-modal">
                <div className="entity-modal-header">
                    <div>
                        <h2>{isEdit ? "Edit Device" : "Add Device"}</h2>

                        <p>
                            {isEdit
                                ? "Update the device name, type, patient assignment, and status."
                                : "Register a new medical device for this hospital."}
                        </p>
                    </div>

                    <button
                        type="button"
                        className="modal-close-button"
                        onClick={onClose}
                        disabled={saving}
                    >
                        ×
                    </button>
                </div>

                <form className="entity-modal-body" onSubmit={handleSubmit}>
                    <div className="form-grid two-columns">
                        <label>
                            Device Identifier *
                            <input
                                type="text"
                                required
                                maxLength={100}
                                value={form.deviceIdentifier}
                                disabled={isEdit}
                                placeholder="e.g. DEV-001"
                                onChange={(event) =>
                                    updateField(
                                        "deviceIdentifier",
                                        event.target.value
                                    )
                                }
                            />
                        </label>

                        <label>
                            Device Name
                            <input
                                type="text"
                                maxLength={200}
                                value={form.name}
                                placeholder="Optional display name"
                                onChange={(event) =>
                                    updateField("name", event.target.value)
                                }
                            />
                        </label>

                        <label>
                            Device Type *
                            <select
                                required
                                value={form.deviceType}
                                onChange={(event) =>
                                    updateField(
                                        "deviceType",
                                        Number(event.target.value) as DeviceTypeEnum
                                    )
                                }
                            >
                                {DEVICE_TYPE_OPTIONS.map((option) => (
                                    <option
                                        key={option.value}
                                        value={option.value}
                                    >
                                        {option.label}
                                    </option>
                                ))}
                            </select>
                        </label>
                    </div>

                    <label className="checkbox-row">
                        <input
                            type="checkbox"
                            checked={form.isActive}
                            onChange={(event) =>
                                updateField("isActive", event.target.checked)
                            }
                        />
                        Active device
                    </label>

                    <div className="entity-modal-actions">
                        <button
                            type="button"
                            className="secondary-button"
                            onClick={onClose}
                            disabled={saving}
                        >
                            Cancel
                        </button>

                        <button
                            type="submit"
                            className="primary-button"
                            disabled={saving}
                        >
                            {saving
                                ? "Saving..."
                                : isEdit
                                    ? "Update Device"
                                    : "Add Device"}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
}
