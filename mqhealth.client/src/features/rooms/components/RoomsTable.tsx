import { confirmDialog } from "../../../shared/components/confirmDialogStore";
import {
    useEffect,
    useState,
} from "react";
import {
    deleteRoom,
    getRoomById,
    getRooms,
} from "../services/roomService";
import type {
    Room,
    RoomOwner,
} from "../types/room.types";
import RoomFormModal from "./RoomFormModal";

import devicesStyles from "../../devices/styles/devices.module.css";
import doctorDashboardStyles from "../../doctor/styles/doctor-dashboard.module.css";
import hospitalsStyles from "../../hospitals/styles/hospitals.module.css";
import patientDashboardStyles from "../../patient/styles/patient-dashboard.module.css";
import usersStyles from "../../users/styles/users.module.css";
import { moduleClasses } from "../../../shared/utils/cx";

const cx = moduleClasses(devicesStyles, doctorDashboardStyles, hospitalsStyles, patientDashboardStyles, usersStyles);

interface RoomsTableProps {
    hospital: RoomOwner;
    onToast: (message: string, type: "success" | "error") => void;
}

type SortDirection = "asc" | "desc";
type BooleanFilter = "all" | "true" | "false";

interface RoomFilters {
    search: string;
    department: string;
    isActive: BooleanFilter;
    isOccupied: BooleanFilter;
}

function booleanFilterToValue(value: BooleanFilter): boolean | undefined {
    if (value === "true") {
        return true;
    }

    if (value === "false") {
        return false;
    }

    return undefined;
}

function formatDate(value: string) {
    return new Date(value).toLocaleDateString();
}

export default function RoomsTable({
    hospital,
    onToast,
}: RoomsTableProps) {
    const [rooms, setRooms] = useState<Room[]>([]);
    const [editingRoom, setEditingRoom] = useState<Room | null>(null);
    const [formOpen, setFormOpen] = useState(false);
    const [loading, setLoading] = useState(false);
    const [savingId, setSavingId] = useState<string | null>(null);
    const [reloadKey, setReloadKey] = useState(0);

    const [sortBy, setSortBy] = useState("roomNumber");
    const [sortDirection, setSortDirection] =
        useState<SortDirection>("asc");

    const [filters, setFilters] = useState<RoomFilters>({
        search: "",
        department: "",
        isActive: "all",
        isOccupied: "all",
    });

    useEffect(() => {
        let cancelled = false;

        async function fetchRooms() {
            /*
                This avoids the React lint warning:
                "Calling setState synchronously within an effect".

                We let the effect finish first, then update state.
            */
            await Promise.resolve();

            if (cancelled) {
                return;
            }

            if (!hospital.isActive) {
                setRooms([]);
                setLoading(false);
                return;
            }

            setLoading(true);

            try {
                const result = await getRooms(hospital.id, {
                    search: filters.search || undefined,
                    department: filters.department || undefined,
                    isActive: booleanFilterToValue(filters.isActive),
                    isOccupied: booleanFilterToValue(filters.isOccupied),
                    sortBy,
                    sortDirection,
                    pageIndex: 0,
                    pageSize: 100,
                });

                if (!cancelled) {
                    setRooms(result);
                }
            } catch {
                if (!cancelled) {
                    onToast("Failed to load rooms.", "error");
                }
            } finally {
                if (!cancelled) {
                    setLoading(false);
                }
            }
        }

        void fetchRooms();

        return () => {
            cancelled = true;
        };
    }, [
        hospital.id,
        hospital.isActive,
        filters.search,
        filters.department,
        filters.isActive,
        filters.isOccupied,
        sortBy,
        sortDirection,
        reloadKey,
        onToast,
    ]);

    function refreshRooms() {
        setReloadKey((current) => current + 1);
    }

    function handleSort(column: string) {
        if (sortBy === column) {
            setSortDirection((current) =>
                current === "asc" ? "desc" : "asc"
            );

            return;
        }

        setSortBy(column);
        setSortDirection("asc");
    }

    function resetFilters() {
        setFilters({
            search: "",
            department: "",
            isActive: "all",
            isOccupied: "all",
        });

        setSortBy("roomNumber");
        setSortDirection("asc");
    }

    function openCreateModal() {
        if (!hospital.isActive) {
            onToast(
                "Activate the hospital before adding rooms.",
                "error"
            );
            return;
        }

        setEditingRoom(null);
        setFormOpen(true);
    }

    async function openEditModal(roomId: string) {
        if (!hospital.isActive) {
            onToast(
                "Activate the hospital before editing rooms.",
                "error"
            );
            return;
        }

        setSavingId(roomId);

        try {
            const room = await getRoomById(hospital.id, roomId);
            setEditingRoom(room);
            setFormOpen(true);
        } catch {
            onToast("Failed to load room details.", "error");
        } finally {
            setSavingId(null);
        }
    }

    async function handleDelete(room: Room) {
        if (!hospital.isActive) {
            onToast(
                "Activate the hospital before deleting rooms.",
                "error"
            );
            return;
        }

        const confirmed = await confirmDialog({
            title: "Delete room",
            message: `Are you sure you want to delete room ${room.roomNumber}?`,
            confirmLabel: "Delete",
            danger: true,
        });

        if (!confirmed) {
            return;
        }

        setSavingId(room.id);

        const result = await deleteRoom(hospital.id, room.id);

        if (result.success) {
            onToast(result.message, "success");
            refreshRooms();
        } else {
            onToast(result.message, "error");
        }

        setSavingId(null);
    }

    return (
        <div className={cx("rooms-section")}>
            <div className={cx("nested-table-header")}>
                <div>
                    <h3>Rooms</h3>

                    <p>
                        Manage rooms for {hospital.name}.
                    </p>

                    {!hospital.isActive && (
                        <p className={cx("configuration-warning")}>
                            This hospital is inactive. Room management is disabled.
                        </p>
                    )}
                </div>

                <button
                    type="button"
                    className={cx("primary-button")}
                    onClick={openCreateModal}
                    disabled={!hospital.isActive}
                    title={
                        hospital.isActive
                            ? "Add room"
                            : "Activate the hospital before adding rooms"
                    }
                >
                    + Add Room
                </button>
            </div>

            <div className={cx("filters-panel hospital-filters-panel compact")}>
                <div className={cx("filter-group")}>
                    <label>Search</label>

                    <input
                        type="text"
                        value={filters.search}
                        placeholder="Room, type..."
                        disabled={!hospital.isActive}
                        onChange={(event) =>
                            setFilters((current) => ({
                                ...current,
                                search: event.target.value,
                            }))
                        }
                    />
                </div>

                <div className={cx("filter-group")}>
                    <label>Department</label>

                    <input
                        type="text"
                        value={filters.department}
                        placeholder="Department"
                        disabled={!hospital.isActive}
                        onChange={(event) =>
                            setFilters((current) => ({
                                ...current,
                                department: event.target.value,
                            }))
                        }
                    />
                </div>

                <div className={cx("filter-group")}>
                    <label>Status</label>

                    <select
                        value={filters.isActive}
                        disabled={!hospital.isActive}
                        onChange={(event) =>
                            setFilters((current) => ({
                                ...current,
                                isActive: event.target.value as BooleanFilter,
                            }))
                        }
                    >
                        <option value="all">All</option>
                        <option value="true">Active</option>
                        <option value="false">Inactive</option>
                    </select>
                </div>

                <div className={cx("filter-group")}>
                    <label>Occupied</label>

                    <select
                        value={filters.isOccupied}
                        disabled={!hospital.isActive}
                        onChange={(event) =>
                            setFilters((current) => ({
                                ...current,
                                isOccupied: event.target.value as BooleanFilter,
                            }))
                        }
                    >
                        <option value="all">All</option>
                        <option value="true">Occupied</option>
                        <option value="false">Free</option>
                    </select>
                </div>

                <div className={cx("filter-actions")}>
                    <button
                        type="button"
                        className={cx("secondary-button small-button")}
                        onClick={resetFilters}
                        disabled={!hospital.isActive}
                    >
                        Reset
                    </button>

                    <button
                        type="button"
                        className={cx("refresh-icon-button")}
                        onClick={refreshRooms}
                        disabled={loading || !hospital.isActive}
                        title="Refresh"
                    >
                        ↻
                    </button>
                </div>
            </div>

            <div className={cx("table-wrapper")}>
                <table className={cx("data-table")}>
                    <thead>
                        <tr>
                            <th onClick={() => handleSort("roomNumber")}>
                                Room
                            </th>

                            <th onClick={() => handleSort("floor")}>
                                Floor
                            </th>

                            <th onClick={() => handleSort("department")}>
                                Department
                            </th>

                            <th onClick={() => handleSort("type")}>
                                Type
                            </th>

                            <th onClick={() => handleSort("capacity")}>
                                Capacity
                            </th>

                            <th>Occupied</th>
                            <th>Status</th>

                            <th onClick={() => handleSort("createdAt")}>
                                Created
                            </th>

                            <th className={cx("text-right")}>Actions</th>
                        </tr>
                    </thead>

                    <tbody data-refreshing={loading || undefined}>
                        {!hospital.isActive ? (
                            <tr>
                                <td colSpan={9}>
                                    Activate the hospital before managing rooms.
                                </td>
                            </tr>
                        ) : loading && rooms.length === 0 ? (
                            <tr>
                                <td colSpan={9}>Loading rooms...</td>
                            </tr>
                        ) : rooms.length === 0 ? (
                            <tr>
                                <td colSpan={9}>No rooms found.</td>
                            </tr>
                        ) : (
                            rooms.map((room) => (
                                <tr key={room.id}>
                                    <td>
                                        <strong>{room.roomNumber}</strong>
                                    </td>

                                    <td>{room.floorNumber ?? "-"}</td>
                                    <td>{room.department || "-"}</td>
                                    <td>{room.roomType || "-"}</td>
                                    <td>{room.capacity}</td>

                                    <td>
                                        <span
                                            className={cx(`badge ${room.patientProfileId
                                                ? "warning"
                                                : "success"
                                                }`)}
                                        >
                                            {room.patientProfileId
                                                ? "Occupied"
                                                : "Free"}
                                        </span>
                                    </td>

                                    <td>
                                        <span
                                            className={cx(`badge ${room.isActive
                                                ? "success"
                                                : "danger"
                                                }`)}
                                        >
                                            {room.isActive
                                                ? "Active"
                                                : "Inactive"}
                                        </span>
                                    </td>

                                    <td>{formatDate(room.createdAt)}</td>

                                    <td className={cx("text-right")}>
                                        <div className={cx("table-action-group right")}>
                                            <button
                                                type="button"
                                                className={cx("secondary-button table-action-button")}
                                                onClick={() =>
                                                    openEditModal(room.id)
                                                }
                                                disabled={
                                                    savingId === room.id ||
                                                    !hospital.isActive
                                                }
                                                title={
                                                    hospital.isActive
                                                        ? "Edit room"
                                                        : "Activate the hospital before editing rooms"
                                                }
                                            >
                                                Edit
                                            </button>

                                            <button
                                                type="button"
                                                className={cx("danger-button")}
                                                onClick={() =>
                                                    handleDelete(room)
                                                }
                                                disabled={
                                                    savingId === room.id ||
                                                    !hospital.isActive
                                                }
                                                title={
                                                    hospital.isActive
                                                        ? "Delete room"
                                                        : "Activate the hospital before deleting rooms"
                                                }
                                            >
                                                Delete
                                            </button>
                                        </div>
                                    </td>
                                </tr>
                            ))
                        )}
                    </tbody>
                </table>
            </div>

            {formOpen && (
                <RoomFormModal
                    key={editingRoom?.id ?? "create-room"}
                    open={formOpen}
                    hospitalId={hospital.id}
                    room={editingRoom}
                    onClose={() => setFormOpen(false)}
                    onSaved={(message) => {
                        setFormOpen(false);
                        onToast(message, "success");
                        refreshRooms();
                    }}
                    onError={(message) => onToast(message, "error")}
                />
            )}
        </div>
    );
}