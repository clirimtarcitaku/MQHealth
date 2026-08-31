import { useState } from "react";
import type { FormEvent } from "react";
import { createRoom, updateRoom } from "../services/roomService";
import type {
    CreateRoomRequest,
    Room,
    UpdateRoomRequest,
} from "../types/room.types";

interface RoomFormModalProps {
    open: boolean;
    hospitalId: string;
    room?: Room | null;
    onClose: () => void;
    onSaved: (message: string, room?: Room) => void;
    onError: (message: string) => void;
}

interface RoomFormState {
    roomNumber: string;
    floorNumber: string;
    department: string;
    roomType: string;
    capacity: string;
    isActive: boolean;
}

function emptyToNull(value: string): string | null {
    const trimmed = value.trim();
    return trimmed ? trimmed : null;
}

function getInitialForm(room?: Room | null): RoomFormState {
    if (!room) {
        return {
            roomNumber: "",
            floorNumber: "",
            department: "",
            roomType: "",
            capacity: "1",
            isActive: true,
        };
    }
    return {
        roomNumber: room.roomNumber,
        floorNumber: room.floorNumber != null ? String(room.floorNumber) : "",
        department: room.department ?? "",
        roomType: room.roomType ?? "",
        capacity: String(room.capacity),
        isActive: room.isActive,
    };
}

export default function RoomFormModal({
    open,
    hospitalId,
    room,
    onClose,
    onSaved,
    onError,
}: RoomFormModalProps) {
    const [form, setForm] = useState<RoomFormState>(() => getInitialForm(room));
    const [saving, setSaving] = useState(false);
    const isEdit = Boolean(room);

    function updateField<K extends keyof RoomFormState>(
        key: K,
        value: RoomFormState[K]
    ) {
        setForm((current) => ({ ...current, [key]: value }));
    }

    async function handleSubmit(event: FormEvent) {
        event.preventDefault();

        if (!form.roomNumber.trim()) {
            onError("Room number is required.");
            return;
        }

        const capacityParsed = parseInt(form.capacity, 10);
        if (isNaN(capacityParsed) || capacityParsed < 1) {
            onError("Capacity must be a positive number.");
            return;
        }

        const floorParsed = form.floorNumber.trim()
            ? parseInt(form.floorNumber, 10)
            : null;

        const payload: CreateRoomRequest = {
            roomNumber: form.roomNumber.trim(),
            floorNumber: floorParsed,
            department: emptyToNull(form.department),
            roomType: emptyToNull(form.roomType),
            capacity: capacityParsed,
            isActive: form.isActive,
        };

        setSaving(true);
        try {
            const result =
                isEdit && room
                    ? await updateRoom(hospitalId, room.id, payload as UpdateRoomRequest)
                    : await createRoom(hospitalId, payload);

            if (result.success) {
                onSaved(result.message, result.data);
            } else {
                onError(result.message);
            }
        } catch {
            onError("An unexpected error occurred.");
        } finally {
            setSaving(false);
        }
    }

    if (!open) return null;

    return (
        <div className="modal-overlay" onClick={onClose}>
            <div className="modal-content" onClick={(e) => e.stopPropagation()}>
                <div className="modal-header">
                    <h2 className="modal-title">
                        {isEdit ? "Edit Room" : "Add Room"}
                    </h2>
                    <button
                        type="button"
                        className="modal-close-btn"
                        onClick={onClose}
                        aria-label="Close"
                    >
                        &times;
                    </button>
                </div>

                <form onSubmit={handleSubmit} className="modal-form">
                    <div className="form-group">
                        <label className="form-label">Room Number *</label>
                        <input
                            type="text"
                            className="input-field"
                            value={form.roomNumber}
                            onChange={(e) => updateField("roomNumber", e.target.value)}
                            placeholder="e.g. 101"
                            disabled={saving}
                            required
                        />
                    </div>

                    <div className="form-group">
                        <label className="form-label">Floor Number</label>
                        <input
                            type="number"
                            className="input-field"
                            value={form.floorNumber}
                            onChange={(e) => updateField("floorNumber", e.target.value)}
                            placeholder="e.g. 1"
                            disabled={saving}
                            min={0}
                        />
                    </div>

                    <div className="form-group">
                        <label className="form-label">Department</label>
                        <input
                            type="text"
                            className="input-field"
                            value={form.department}
                            onChange={(e) => updateField("department", e.target.value)}
                            placeholder="e.g. Cardiology"
                            disabled={saving}
                        />
                    </div>

                    <div className="form-group">
                        <label className="form-label">Room Type</label>
                        <input
                            type="text"
                            className="input-field"
                            value={form.roomType}
                            onChange={(e) => updateField("roomType", e.target.value)}
                            placeholder="e.g. ICU, General"
                            disabled={saving}
                        />
                    </div>

                    <div className="form-group">
                        <label className="form-label">Capacity *</label>
                        <input
                            type="number"
                            className="input-field"
                            value={form.capacity}
                            onChange={(e) => updateField("capacity", e.target.value)}
                            min={1}
                            disabled={saving}
                            required
                        />
                    </div>

                    <div className="form-group form-group-checkbox">
                        <label className="checkbox-label">
                            <input
                                type="checkbox"
                                checked={form.isActive}
                                onChange={(e) =>
                                    updateField("isActive", e.target.checked)
                                }
                                disabled={saving}
                            />
                            Active
                        </label>
                    </div>

                    <div className="modal-footer">
                        <button
                            type="button"
                            className="btn-secondary"
                            onClick={onClose}
                            disabled={saving}
                        >
                            Cancel
                        </button>
                        <button
                            type="submit"
                            className="btn-primary"
                            disabled={saving}
                        >
                            {saving
                                ? "Saving..."
                                : isEdit
                                ? "Save Changes"
                                : "Create Room"}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
}
