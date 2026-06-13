import {
    useEffect,
    useState,
} from "react";
import type { FormEvent } from "react";
import {
    createRoom,
    updateRoom,
} from "../services/hospitalService";
import type {
    CreateRoomRequest,
    Room,
} from "../types/hospital.types";

interface RoomFormModalProps {
    open: boolean;
    hospitalId: string;
    room?: Room | null;
    onClose: () => void;
    onSaved: (message: string) => void;
    onError: (message: string) => void;
}

interface RoomFormState {
    patientProfileId: string;
    roomNumber: string;
    floorNumber: string;
    department: string;
    roomType: string;
    capacity: string;
    isActive: boolean;
}

const emptyForm: RoomFormState = {
    patientProfileId: "",
    roomNumber: "",
    floorNumber: "",
    department: "",
    roomType: "",
    capacity: "1",
    isActive: true,
};

function emptyToNull(value: string): string | null {
    const trimmed = value.trim();
    return trimmed ? trimmed : null;
}

function optionalNumber(value: string): number | null {
    if (!value.trim()) {
        return null;
    }

    const parsed = Number(value);

    if (Number.isNaN(parsed)) {
        return null;
    }

    return parsed;
}

export default function RoomFormModal({
    open,
    hospitalId,
    room,
    onClose,
    onSaved,
    onError,
}: RoomFormModalProps) {
    const [form, setForm] = useState<RoomFormState>(emptyForm);
    const [saving, setSaving] = useState(false);

    const isEdit = Boolean(room);

    useEffect(() => {
        if (!open) {
            return;
        }

        if (!room) {
            setForm(emptyForm);
            return;
        }

        setForm({
            patientProfileId: room.patientProfileId ?? "",
            roomNumber: room.roomNumber,
            floorNumber: room.floorNumber?.toString() ?? "",
            department: room.department ?? "",
            roomType: room.roomType ?? "",
            capacity: room.capacity.toString(),
            isActive: room.isActive,
        });
    }, [open, room]);

    function updateField<K extends keyof RoomFormState>(
        key: K,
        value: RoomFormState[K]
    ) {
        setForm((current) => ({
            ...current,
            [key]: value,
        }));
    }

    function buildRequest(): CreateRoomRequest {
        return {
            patientProfileId: emptyToNull(form.patientProfileId),
            roomNumber: form.roomNumber.trim(),
            floorNumber: optionalNumber(form.floorNumber),
            department: emptyToNull(form.department),
            roomType: emptyToNull(form.roomType),
            capacity: Number(form.capacity),
            isActive: form.isActive,
        };
    }

    async function handleSubmit(event: FormEvent) {
        event.preventDefault();

        if (!form.roomNumber.trim()) {
            onError("Room number is required.");
            return;
        }

        const capacity = Number(form.capacity);

        if (Number.isNaN(capacity) || capacity <= 0) {
            onError("Room capacity must be greater than zero.");
            return;
        }

        setSaving(true);

        const request = buildRequest();

        const result =
            isEdit && room
                ? await updateRoom(hospitalId, room.id, request)
                : await createRoom(hospitalId, request);

        setSaving(false);

        if (!result.success) {
            onError(result.message);
            return;
        }

        onSaved(result.message);
    }

    if (!open) {
        return null;
    }

    return (
        <div className="entity-modal-backdrop">
            <div className="entity-modal">
                <div className="entity-modal-header">
                    <div>
                        <h2>{isEdit ? "Edit Room" : "Create Room"}</h2>

                        <p>
                            Manage room number, department, capacity, and patient assignment.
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

                <form
                    className="entity-modal-body"
                    onSubmit={handleSubmit}
                >
                    <div className="form-grid two-columns">
                        <label>
                            Room Number
                            <input
                                type="text"
                                value={form.roomNumber}
                                onChange={(event) =>
                                    updateField("roomNumber", event.target.value)
                                }
                                required
                            />
                        </label>

                        <label>
                            Floor Number
                            <input
                                type="number"
                                value={form.floorNumber}
                                onChange={(event) =>
                                    updateField("floorNumber", event.target.value)
                                }
                            />
                        </label>

                        <label>
                            Department
                            <input
                                type="text"
                                value={form.department}
                                onChange={(event) =>
                                    updateField("department", event.target.value)
                                }
                            />
                        </label>

                        <label>
                            Room Type
                            <input
                                type="text"
                                value={form.roomType}
                                onChange={(event) =>
                                    updateField("roomType", event.target.value)
                                }
                            />
                        </label>

                        <label>
                            Capacity
                            <input
                                type="number"
                                min="1"
                                value={form.capacity}
                                onChange={(event) =>
                                    updateField("capacity", event.target.value)
                                }
                                required
                            />
                        </label>

                        <label>
                            Patient Profile Id
                            <input
                                type="text"
                                value={form.patientProfileId}
                                placeholder="Optional"
                                onChange={(event) =>
                                    updateField(
                                        "patientProfileId",
                                        event.target.value
                                    )
                                }
                            />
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
                        Active room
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
                                    ? "Update Room"
                                    : "Create Room"}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
}