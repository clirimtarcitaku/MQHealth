import { useState } from "react";
import type { FormEvent } from "react";
import { createRoom, updateRoom } from "../services/roomService";
import type {
    CreateRoomRequest,
    Room,
    UpdateRoomRequest,
} from "../types/room.types";
import hospitalsStyles from "../../hospitals/styles/hospitals.module.css";
import Modal, { ModalForm, ModalActions } from "../../../shared/components/Modal";
import { moduleClasses } from "../../../shared/utils/cx";

const cx = moduleClasses(hospitalsStyles);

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
            // The form doesn't edit the occupant; send it back unchanged so
            // saving room details never unassigns the patient.
            patientProfileId: room?.patientProfileId ?? null,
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
        <Modal
            open={open}
            title={isEdit ? "Edit Room" : "Add Room"}
            description={
                isEdit
                    ? "Update room details, capacity, and status."
                    : "Add a new room to this hospital."
            }
            busy={saving}
            onClose={onClose}
        >
            <ModalForm onSubmit={handleSubmit}>
                <div className={cx("form-grid two-columns")}>
                    <label>
                        Room Number *
                        <input
                            type="text"
                            value={form.roomNumber}
                            onChange={(e) => updateField("roomNumber", e.target.value)}
                            placeholder="e.g. 101"
                            disabled={saving}
                            required
                        />
                    </label>

                    <label>
                        Floor Number
                        <input
                            type="number"
                            value={form.floorNumber}
                            onChange={(e) => updateField("floorNumber", e.target.value)}
                            placeholder="e.g. 1"
                            disabled={saving}
                            min={0}
                        />
                    </label>

                    <label>
                        Department
                        <input
                            type="text"
                            value={form.department}
                            onChange={(e) => updateField("department", e.target.value)}
                            placeholder="e.g. Cardiology"
                            disabled={saving}
                        />
                    </label>

                    <label>
                        Room Type
                        <input
                            type="text"
                            value={form.roomType}
                            onChange={(e) => updateField("roomType", e.target.value)}
                            placeholder="e.g. ICU, General"
                            disabled={saving}
                        />
                    </label>

                    <label>
                        Capacity *
                        <input
                            type="number"
                            value={form.capacity}
                            onChange={(e) => updateField("capacity", e.target.value)}
                            min={1}
                            disabled={saving}
                            required
                        />
                    </label>
                </div>

                <label className={cx("checkbox-row")}>
                    <input
                        type="checkbox"
                        checked={form.isActive}
                        onChange={(e) =>
                            updateField("isActive", e.target.checked)
                        }
                        disabled={saving}
                    />
                    Active room
                </label>

                <ModalActions>
                    <button
                        type="button"
                        className={cx("secondary-button")}
                        onClick={onClose}
                        disabled={saving}
                    >
                        Cancel
                    </button>
                    <button
                        type="submit"
                        className={cx("primary-button")}
                        disabled={saving}
                    >
                        {saving
                            ? "Saving..."
                            : isEdit
                            ? "Save Changes"
                            : "Create Room"}
                    </button>
                </ModalActions>
            </ModalForm>
        </Modal>
    );
}
