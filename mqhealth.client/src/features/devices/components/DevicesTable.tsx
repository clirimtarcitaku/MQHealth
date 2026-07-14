import { FormEvent, useCallback, useEffect, useRef, useState } from "react";
import {
    deactivateDevice,
    deleteDevice,
    getDevices,
} from "../services/deviceService";
import type {
    DeviceFilters,
    DeviceTypeEnum,
    MedicalDevice,
} from "../types/device.types";
import { DeviceTypeEnum as DTE, deviceTypeToString } from "../types/device.types";
import DeviceFormModal from "./DeviceFormModal";

type SortDirection = "asc" | "desc";

interface DevicesTableProps {
    onDeviceSelected: (deviceId: string) => void;
    onToast: (message: string, type: "success" | "error") => void;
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

const defaultSortBy = "createdAt";
const defaultSortDirection: SortDirection = "desc";

function booleanFilterToValue(value: "all" | "true" | "false"): boolean | undefined {
    if (value === "true") return true;
    if (value === "false") return false;
    return undefined;
}

function formatDate(value: string) {
    return new Date(value).toLocaleDateString();
}

export default function DevicesTable({
    onDeviceSelected,
    onToast,
}: DevicesTableProps) {
    const [devices, setDevices] = useState<MedicalDevice[]>([]);
    const [hospitals, setHospitals] = useState<any[]>([]);
    const [selectedHospitalId, setSelectedHospitalId] = useState<string>("");
    const [formOpen, setFormOpen] = useState(false);
    const [loading, setLoading] = useState(false);
    const [savingId, setSavingId] = useState<string | null>(null);

    const [sortBy, setSortBy] = useState(defaultSortBy);
    const [sortDirection, setSortDirection] = useState<SortDirection>(
        defaultSortDirection
    );

    const [filters, setFilters] = useState<DeviceFilters>({
        search: "",
        deviceTypes: [],
        isActive: "all",
    });

    const [appliedFilters, setAppliedFilters] = useState<DeviceFilters>({
        search: "",
        deviceTypes: [],
        isActive: "all",
    });

    const latestRequestId = useRef(0);

    // Load hospitals on mount
    useEffect(() => {
        const loadHospitals = async () => {
            try {
                const response = await fetch("/api/hospitals?pageSize=100");
                const data = await response.json();
                if (data.success && data.data?.items) {
                    setHospitals(data.data.items);
                }
            } catch {
                onToast("Failed to load hospitals.", "error");
            }
        };

        loadHospitals();
    }, [onToast]);

    const fetchDevices = useCallback(async () => {
        if (!selectedHospitalId) {
            setDevices([]);
            return;
        }

        const requestId = latestRequestId.current + 1;
        latestRequestId.current = requestId;

        setLoading(true);

        try {
            const result = await getDevices(selectedHospitalId, {
                search: appliedFilters.search || undefined,
                deviceTypes: appliedFilters.deviceTypes.length > 0 ? appliedFilters.deviceTypes : undefined,
                isActive: booleanFilterToValue(appliedFilters.isActive),
                sortBy,
                sortDirection,
                pageIndex: 0,
                pageSize: 100,
            });

            if (latestRequestId.current === requestId) {
                setDevices(result.items);
            }
        } catch {
            if (latestRequestId.current === requestId) {
                onToast("Failed to load devices.", "error");
            }
        } finally {
            if (latestRequestId.current === requestId) {
                setLoading(false);
            }
        }
    }, [selectedHospitalId, appliedFilters, sortBy, sortDirection, onToast]);

    useEffect(() => {
        fetchDevices();
    }, [fetchDevices]);

    function handleApplyFilters(event?: FormEvent<HTMLFormElement>) {
        event?.preventDefault();
        setAppliedFilters({ ...filters });
    }

    function handleResetFilters() {
        setFilters({ search: "", deviceTypes: [], isActive: "all" });
        setAppliedFilters({ search: "", deviceTypes: [], isActive: "all" });
        setSortBy(defaultSortBy);
        setSortDirection(defaultSortDirection);
    }

    function handleSort(column: string) {
        if (sortBy === column) {
            setSortDirection((current) => (current === "asc" ? "desc" : "asc"));
            return;
        }

        setSortBy(column);
        setSortDirection("asc");
    }

    function toggleDeviceType(type: DeviceTypeEnum) {
        setFilters((current) => ({
            ...current,
            deviceTypes: current.deviceTypes.includes(type)
                ? current.deviceTypes.filter((t) => t !== type)
                : [...current.deviceTypes, type],
        }));
    }

    async function handleDeactivate(deviceId: string) {
        if (!selectedHospitalId) return;

        setSavingId(deviceId);
        const result = await deactivateDevice(selectedHospitalId, deviceId);

        if (result.success) {
            onToast(result.message, "success");
            await fetchDevices();
        } else {
            onToast(result.message, "error");
        }

        setSavingId(null);
    }

    async function handleDelete(deviceId: string) {
        if (!selectedHospitalId) return;
        if (!confirm("Are you sure you want to permanently delete this device and all its data?")) {
            return;
        }

        setSavingId(deviceId);
        const result = await deleteDevice(selectedHospitalId, deviceId);

        if (result.success) {
            onToast(result.message, "success");
            await fetchDevices();
        } else {
            onToast(result.message, "error");
        }

        setSavingId(null);
    }

    if (!selectedHospitalId) {
        return (
            <div className="devices-section">
                <div className="devices-filters">
                    <div className="hospital-selector-container">
                        <label htmlFor="hospital-select">
                            Select Hospital (Required):
                        </label>
                        <select
                            id="hospital-select"
                            value={selectedHospitalId}
                            onChange={(e) => setSelectedHospitalId(e.target.value)}
                            className="hospital-select"
                        >
                            <option value="">-- Choose a Hospital --</option>
                            {hospitals.map((hospital) => (
                                <option key={hospital.id} value={hospital.id}>
                                    {hospital.name}
                                </option>
                            ))}
                        </select>
                    </div>
                </div>
            </div>
        );
    }

    return (
        <div className="devices-section">
            <DeviceFormModal
                open={formOpen}
                hospitalId={selectedHospitalId}
                onClose={() => setFormOpen(false)}
                onSuccess={() => {
                    setFormOpen(false);
                    onToast("Device created successfully.", "success");
                    fetchDevices();
                }}
                onError={(message) => onToast(message, "error")}
            />

            <div className="devices-filters">
                <div className="hospital-selector-container">
                    <label htmlFor="hospital-select">Hospital:</label>
                    <select
                        id="hospital-select"
                        value={selectedHospitalId}
                        onChange={(e) => setSelectedHospitalId(e.target.value)}
                        className="hospital-select"
                    >
                        {hospitals.map((hospital) => (
                            <option key={hospital.id} value={hospital.id}>
                                {hospital.name}
                            </option>
                        ))}
                    </select>
                </div>

                <form onSubmit={handleApplyFilters} className="filter-form">
                    <input
                        type="text"
                        placeholder="Search by identifier or name..."
                        value={filters.search}
                        onChange={(e) =>
                            setFilters((current) => ({
                                ...current,
                                search: e.target.value,
                            }))
                        }
                        className="filter-input"
                    />

                    <div className="device-type-filter">
                        <label>Device Types:</label>
                        <div className="device-type-options">
                            {DEVICE_TYPES.map((type) => (
                                <label key={type.value} className="checkbox-label">
                                    <input
                                        type="checkbox"
                                        checked={filters.deviceTypes.includes(type.value)}
                                        onChange={() => toggleDeviceType(type.value)}
                                    />
                                    {type.label}
                                </label>
                            ))}
                        </div>
                    </div>

                    <select
                        value={filters.isActive}
                        onChange={(e) =>
                            setFilters((current) => ({
                                ...current,
                                isActive: e.target.value as "all" | "true" | "false",
                            }))
                        }
                        className="filter-select"
                    >
                        <option value="all">All Statuses</option>
                        <option value="true">Active</option>
                        <option value="false">Inactive</option>
                    </select>

                    <button type="submit" className="btn-primary">
                        Apply Filters
                    </button>

                    <button
                        type="button"
                        onClick={handleResetFilters}
                        className="btn-secondary"
                    >
                        Reset
                    </button>
                </form>
            </div>

            <div className="devices-toolbar">
                <button
                    onClick={() => setFormOpen(true)}
                    className="btn-primary"
                >
                    + Create Device
                </button>
            </div>

            {loading ? (
                <div className="loading">Loading devices...</div>
            ) : devices.length === 0 ? (
                <div className="empty-state">
                    <p>No devices found</p>
                </div>
            ) : (
                <div className="table-wrapper">
                    <table className="devices-table">
                        <thead>
                            <tr>
                                <th onClick={() => handleSort("deviceIdentifier")}>
                                    Device ID
                                    {sortBy === "deviceIdentifier" &&
                                        (sortDirection === "asc" ? " ↑" : " ↓")}
                                </th>
                                <th onClick={() => handleSort("name")}>
                                    Name
                                    {sortBy === "name" &&
                                        (sortDirection === "asc" ? " ↑" : " ↓")}
                                </th>
                                <th onClick={() => handleSort("type")}>
                                    Type
                                    {sortBy === "type" &&
                                        (sortDirection === "asc" ? " ↑" : " ↓")}
                                </th>
                                <th onClick={() => handleSort("status")}>
                                    Status
                                    {sortBy === "status" &&
                                        (sortDirection === "asc" ? " ↑" : " ↓")}
                                </th>
                                <th onClick={() => handleSort("createdAt")}>
                                    Created
                                    {sortBy === "createdAt" &&
                                        (sortDirection === "asc" ? " ↑" : " ↓")}
                                </th>
                                <th>Actions</th>
                            </tr>
                        </thead>
                        <tbody>
                            {devices.map((device) => (
                                <tr key={device.id}>
                                    <td>{device.deviceIdentifier}</td>
                                    <td>{device.name || "-"}</td>
                                    <td>{deviceTypeToString(device.deviceType)}</td>
                                    <td>
                                        <span
                                            className={`status-badge ${
                                                device.isActive
                                                    ? "status-active"
                                                    : "status-inactive"
                                            }`}
                                        >
                                            {device.isActive
                                                ? "Active"
                                                : "Inactive"}
                                        </span>
                                    </td>
                                    <td>{formatDate(device.createdAt)}</td>
                                    <td className="actions-cell">
                                        <button
                                            onClick={() =>
                                                onDeviceSelected(device.id)
                                            }
                                            className="btn-action btn-view"
                                            disabled={savingId === device.id}
                                        >
                                            View
                                        </button>

                                        {device.isActive ? (
                                            <button
                                                onClick={() =>
                                                    handleDeactivate(
                                                        device.id
                                                    )
                                                }
                                                className="btn-action btn-deactivate"
                                                disabled={
                                                    savingId === device.id
                                                }
                                            >
                                                {savingId === device.id
                                                    ? "..."
                                                    : "Deactivate"}
                                            </button>
                                        ) : (
                                            <button
                                                onClick={() =>
                                                    handleDelete(device.id)
                                                }
                                                className="btn-action btn-delete"
                                                disabled={
                                                    savingId === device.id
                                                }
                                            >
                                                {savingId === device.id
                                                    ? "..."
                                                    : "Delete"}
                                            </button>
                                        )}
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            )}
        </div>
    );
}
