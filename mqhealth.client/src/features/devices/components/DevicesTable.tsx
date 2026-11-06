import { confirmDialog } from "../../../shared/components/confirmDialogStore";
import {
    useCallback,
    useEffect,
    useRef,
    useState,
} from "react";
import type { FormEvent } from "react";
import {
    activateDevice,
    deactivateDevice,
    deleteDevice,
    getDevices,
} from "../services/deviceService";
import type {
    DeviceTypeEnum,
    MedicalDevice,
} from "../types/device.types";
import { deviceTypeToString } from "../types/device.types";

interface MultiSelectOption {
    value: DeviceTypeEnum;
    label: string;
}
import { DEVICE_TYPE_OPTIONS } from "../constants/deviceConstants";
import { getHospitals } from "../../hospitals/services/hospitalService";
import type { HospitalList } from "../../hospitals/types/hospital.types";
import DeviceFormModal from "./DeviceFormModal";

import devicesStyles from "../styles/devices.module.css";
import adminStyles from "../../admin/styles/admin.module.css";
import doctorDashboardStyles from "../../doctor/styles/doctor-dashboard.module.css";
import hospitalsStyles from "../../hospitals/styles/hospitals.module.css";
import patientDashboardStyles from "../../patient/styles/patient-dashboard.module.css";
import usersStyles from "../../users/styles/users.module.css";
import { moduleClasses } from "../../../shared/utils/cx";

const cx = moduleClasses(devicesStyles, adminStyles, doctorDashboardStyles, hospitalsStyles, patientDashboardStyles, usersStyles);

type SortDirection = "asc" | "desc";
type BooleanFilter = "all" | "true" | "false";

interface DevicesTableProps {
    selectedHospitalId: string;
    onHospitalChange: (hospitalId: string) => void;
    onDeviceSelected: (deviceId: string) => void;
    onToast: (message: string, type: "success" | "error") => void;
}

interface DeviceFilters {
    search: string;
    deviceTypes: DeviceTypeEnum[];
    isActive: BooleanFilter;
}

const defaultSortBy = "createdAt";
const defaultSortDirection: SortDirection = "desc";

function getDefaultFilters(): DeviceFilters {
    return { search: "", deviceTypes: [], isActive: "all" };
}

function booleanFilterToValue(
    value: BooleanFilter
): boolean | undefined {
    if (value === "true") return true;
    if (value === "false") return false;
    return undefined;
}

function formatDate(value: string) {
    return new Date(value).toLocaleDateString();
}

function MultiSelectDropdown({
    label,
    placeholder,
    options,
    selectedValues,
    onChange,
}: {
    label: string;
    placeholder: string;
    options: MultiSelectOption[];
    selectedValues: DeviceTypeEnum[];
    onChange: (values: DeviceTypeEnum[]) => void;
}) {
    const wrapperRef = useRef<HTMLDivElement | null>(null);
    const [open, setOpen] = useState(false);

    const selectedLabels = options
        .filter((o) => selectedValues.includes(o.value))
        .map((o) => o.label);

    function toggleValue(value: DeviceTypeEnum) {
        if (selectedValues.includes(value)) {
            onChange(selectedValues.filter((v) => v !== value));
        } else {
            onChange([...selectedValues, value]);
        }
    }

    useEffect(() => {
        function handleClickOutside(e: MouseEvent) {
            if (
                wrapperRef.current &&
                !wrapperRef.current.contains(e.target as Node)
            ) {
                setOpen(false);
            }
        }

        if (open) {
            document.addEventListener("mousedown", handleClickOutside);
        }

        return () => {
            document.removeEventListener("mousedown", handleClickOutside);
        };
    }, [open]);

    return (
        <div ref={wrapperRef} className={cx("filter-group device-type-select-wrapper")}>
            <label>{label}</label>

            <button
                type="button"
                className={cx("device-type-select-button")}
                onClick={() => setOpen((c) => !c)}
            >
                <span className={cx("device-type-select-label")}>
                    {selectedLabels.length > 0
                        ? selectedLabels.join(", ")
                        : placeholder}
                </span>

                <span className={cx("device-type-select-arrow")}>
                    {open ? "▲" : "▼"}
                </span>
            </button>

            {open && (
                <div className={cx("device-type-select-dropdown")}>
                    <div className={cx("device-type-select-list")}>
                        {options.map((option) => (
                            <label
                                key={option.value}
                                className={cx("device-type-select-option")}
                            >
                                <input
                                    type="checkbox"
                                    checked={selectedValues.includes(option.value)}
                                    onChange={() => toggleValue(option.value)}
                                />

                                <span>{option.label}</span>
                            </label>
                        ))}
                    </div>

                    <div className={cx("device-type-select-divider")} />

                    <button
                        type="button"
                        className={cx("device-type-select-clear")}
                        onClick={() => onChange([])}
                        disabled={selectedValues.length === 0}
                    >
                        Clear
                    </button>
                </div>
            )}
        </div>
    );
}

export default function DevicesTable({
    selectedHospitalId,
    onHospitalChange,
    onDeviceSelected,
    onToast,
}: DevicesTableProps) {
    const [devices, setDevices] = useState<MedicalDevice[]>([]);
    const [hospitals, setHospitals] = useState<HospitalList[]>([]);
    const [formOpen, setFormOpen] = useState(false);
    const [loading, setLoading] = useState(false);
    const [hospitalsLoading, setHospitalsLoading] = useState(true);
    const [savingId, setSavingId] = useState<string | null>(null);

    const [sortBy, setSortBy] = useState(defaultSortBy);
    const [sortDirection, setSortDirection] =
        useState<SortDirection>(defaultSortDirection);

    const [filters, setFilters] = useState<DeviceFilters>(getDefaultFilters);
    const [appliedFilters, setAppliedFilters] =
        useState<DeviceFilters>(getDefaultFilters);

    const latestRequestId = useRef(0);

    // Load hospitals once on mount
    useEffect(() => {
        let cancelled = false;

        async function fetchHospitals() {
            setHospitalsLoading(true);

            try {
                const result = await getHospitals({
                    sortBy: "name",
                    sortDirection: "asc",
                    pageIndex: 0,
                    pageSize: 200,
                });

                if (!cancelled) {
                    setHospitals(result);
                }
            } catch {
                if (!cancelled) {
                    onToast("Failed to load hospitals.", "error");
                }
            } finally {
                if (!cancelled) {
                    setHospitalsLoading(false);
                }
            }
        }

        void fetchHospitals();

        return () => {
            cancelled = true;
        };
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
                deviceTypes:
                    appliedFilters.deviceTypes.length > 0
                        ? appliedFilters.deviceTypes
                        : undefined,
                isActive: booleanFilterToValue(appliedFilters.isActive),
                sortBy,
                sortDirection,
                pageIndex: 0,
                pageSize: 200,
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
        void fetchDevices();
    }, [fetchDevices]);

    function handleApplyFilters(event?: FormEvent) {
        event?.preventDefault();
        setAppliedFilters({ ...filters });
    }

    function handleResetFilters() {
        const reset = getDefaultFilters();
        setFilters(reset);
        setAppliedFilters(reset);
        setSortBy(defaultSortBy);
        setSortDirection(defaultSortDirection);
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

    function getSortIcon(column: string) {
        if (sortBy !== column) {
            return <span className={cx("sort-icon")}>↕</span>;
        }

        return (
            <span className={cx("sort-icon")}>
                {sortDirection === "asc" ? "↑" : "↓"}
            </span>
        );
    }

    async function handleToggleActive(
        event: React.MouseEvent,
        device: MedicalDevice
    ) {
        event.stopPropagation();

        setSavingId(device.id);

        const result = device.isActive
            ? await deactivateDevice(selectedHospitalId, device.id)
            : await activateDevice(selectedHospitalId, device.id);

        setSavingId(null);

        if (result.success) {
            onToast(result.message, "success");
            void fetchDevices();
        } else {
            onToast(result.message, "error");
        }
    }

    async function handleDelete(
        event: React.MouseEvent,
        device: MedicalDevice
    ) {
        event.stopPropagation();

        const confirmed = await confirmDialog({
            title: "Delete device",
            message: `Are you sure you want to permanently delete "${device.name ?? device.deviceIdentifier}" and all its data?`,
            confirmLabel: "Delete",
            danger: true,
        });

        if (!confirmed) {
            return;
        }

        setSavingId(device.id);

        const result = await deleteDevice(selectedHospitalId, device.id);

        setSavingId(null);

        if (result.success) {
            onToast(result.message, "success");
            void fetchDevices();
        } else {
            onToast(result.message, "error");
        }
    }

    const selectedHospital = hospitals.find(
        (h) => h.id === selectedHospitalId
    );

    // Show hospital selector prompt if no hospital is selected
    if (!selectedHospitalId) {
        return (
            <div className={cx("device-hospital-selector-panel")}>
                <div className={cx("section-header")}>
                    <div>
                        <h3>Medical Devices</h3>
                        <p>
                            Select a hospital below to view and manage its
                            devices.
                        </p>
                    </div>
                </div>

                <div className={cx("device-hospital-selector-card")}>
                    <h3>Select a Hospital</h3>
                    <p>
                        A hospital must be selected before you can view or manage
                        devices.
                    </p>

                    <div className={cx("device-hospital-select-row")}>
                        <label htmlFor="device-hospital-select">
                            Hospital
                        </label>

                        <select
                            id="device-hospital-select"
                            value=""
                            disabled={hospitalsLoading}
                            onChange={(event) =>
                                onHospitalChange(event.target.value)
                            }
                        >
                            <option value="" disabled>
                                {hospitalsLoading
                                    ? "Loading hospitals..."
                                    : "- Choose a hospital -"}
                            </option>

                            {hospitals.map((hospital) => (
                                <option
                                    key={hospital.id}
                                    value={hospital.id}
                                >
                                    {hospital.name}
                                    {hospital.city
                                        ? ` – ${hospital.city}`
                                        : ""}
                                </option>
                            ))}
                        </select>
                    </div>
                </div>
            </div>
        );
    }

    return (
        <div className={cx("devices-section")}>
            {formOpen && (
                <DeviceFormModal
                    open={formOpen}
                    hospitalId={selectedHospitalId}
                    onClose={() => setFormOpen(false)}
                    onSaved={(message) => {
                        setFormOpen(false);
                        onToast(message, "success");
                        void fetchDevices();
                    }}
                    onError={(message) => onToast(message, "error")}
                />
            )}

            {/* Toolbar: title + hospital switcher + add button */}
            <div className={cx("devices-toolbar")}>
                <div>
                    <h3>
                        {selectedHospital
                            ? `Devices - ${selectedHospital.name}`
                            : "Medical Devices"}
                    </h3>

                    <div className={cx("devices-hospital-row")}>
                        <label htmlFor="device-hospital-switcher">
                            Hospital:
                        </label>

                        <select
                            id="device-hospital-switcher"
                            value={selectedHospitalId}
                            onChange={(event) =>
                                onHospitalChange(event.target.value)
                            }
                        >
                            {hospitals.map((hospital) => (
                                <option
                                    key={hospital.id}
                                    value={hospital.id}
                                >
                                    {hospital.name}
                                    {hospital.city
                                        ? ` – ${hospital.city}`
                                        : ""}
                                </option>
                            ))}
                        </select>
                    </div>
                </div>

                <button
                    type="button"
                    className={cx("primary-button")}
                    onClick={() => setFormOpen(true)}
                >
                    + Add Device
                </button>
            </div>

            {/* Filters */}
            <form
                className={cx("device-filters-panel")}
                onSubmit={handleApplyFilters}
            >
                <div className={cx("filter-group")}>
                    <label htmlFor="device-search">Search</label>

                    <input
                        id="device-search"
                        type="text"
                        value={filters.search}
                        placeholder="Identifier or name..."
                        onChange={(event) =>
                            setFilters((current) => ({
                                ...current,
                                search: event.target.value,
                            }))
                        }
                    />
                </div>

                <MultiSelectDropdown
                    label="Device Types"
                    placeholder="All types"
                    options={DEVICE_TYPE_OPTIONS}
                    selectedValues={filters.deviceTypes}
                    onChange={(values) =>
                        setFilters((current) => ({
                            ...current,
                            deviceTypes: values,
                        }))
                    }
                />

                <div className={cx("filter-group")}>
                    <label htmlFor="device-status">Status</label>

                    <select
                        id="device-status"
                        value={filters.isActive}
                        onChange={(event) =>
                            setFilters((current) => ({
                                ...current,
                                isActive: event.target.value as BooleanFilter,
                            }))
                        }
                    >
                        <option value="all">All statuses</option>
                        <option value="true">Active</option>
                        <option value="false">Inactive</option>
                    </select>
                </div>

                <div />

                <div className={cx("filter-actions")}>
                    <button
                        type="submit"
                        className={cx("primary-button small-button")}
                    >
                        Apply
                    </button>

                    <button
                        type="button"
                        className={cx("secondary-button small-button")}
                        onClick={handleResetFilters}
                    >
                        Reset
                    </button>

                    <button
                        type="button"
                        className={cx("refresh-icon-button")}
                        title="Refresh"
                        onClick={() => void fetchDevices()}
                        disabled={loading}
                    >
                        ↻
                    </button>
                </div>
            </form>

            {/* Table */}
            {loading && devices.length === 0 ? (
                <p className={cx("loading-text")}>Loading devices...</p>
            ) : devices.length === 0 ? (
                <div className={cx("empty-state")}>
                    <h3>No devices found</h3>
                    <p>
                        Try adjusting the filters or add a new device.
                    </p>
                </div>
            ) : (
                <div className={cx("device-table-wrapper")} data-refreshing={loading || undefined}>
                    <table className={cx("device-table")}>
                        <thead>
                            <tr>
                                <th>
                                    <button
                                        type="button"
                                        className={cx(`sort-button ${sortBy === "deviceIdentifier" ? "active" : ""}`)}
                                        onClick={() =>
                                            handleSort("deviceIdentifier")
                                        }
                                    >
                                        Identifier
                                        {getSortIcon("deviceIdentifier")}
                                    </button>
                                </th>

                                <th>
                                    <button
                                        type="button"
                                        className={cx(`sort-button ${sortBy === "name" ? "active" : ""}`)}
                                        onClick={() => handleSort("name")}
                                    >
                                        Name
                                        {getSortIcon("name")}
                                    </button>
                                </th>

                                <th>
                                    <button
                                        type="button"
                                        className={cx(`sort-button ${sortBy === "type" ? "active" : ""}`)}
                                        onClick={() => handleSort("type")}
                                    >
                                        Type
                                        {getSortIcon("type")}
                                    </button>
                                </th>

                                <th>
                                    <button
                                        type="button"
                                        className={cx(`sort-button ${sortBy === "status" ? "active" : ""}`)}
                                        onClick={() => handleSort("status")}
                                    >
                                        Status
                                        {getSortIcon("status")}
                                    </button>
                                </th>

                                <th>
                                    <button
                                        type="button"
                                        className={cx(`sort-button ${sortBy === "createdAt" ? "active" : ""}`)}
                                        onClick={() => handleSort("createdAt")}
                                    >
                                        Created
                                        {getSortIcon("createdAt")}
                                    </button>
                                </th>

                                <th className={cx("text-right")}>Actions</th>
                            </tr>
                        </thead>

                        <tbody>
                            {devices.map((device) => {
                                const isSaving = savingId === device.id;

                                return (
                                    <tr
                                        key={device.id}
                                        className={cx("clickable-row")}
                                        onClick={() =>
                                            onDeviceSelected(device.id)
                                        }
                                    >
                                        <td>
                                            <strong>
                                                {device.deviceIdentifier}
                                            </strong>
                                        </td>

                                        <td>{device.name ?? "-"}</td>

                                        <td>
                                            {deviceTypeToString(
                                                device.deviceType
                                            )}
                                        </td>

                                        <td>
                                            <span
                                                className={cx(`badge ${device.isActive ? "success" : "danger"}`)}
                                            >
                                                {device.isActive
                                                    ? "Active"
                                                    : "Inactive"}
                                            </span>
                                        </td>

                                        <td>
                                            {formatDate(device.createdAt)}
                                        </td>

                                        <td>
                                            <div className={cx("table-action-group right")}>
                                                <button
                                                    type="button"
                                                    className={cx(`table-action-button ${device.isActive ? "danger-button" : "primary-button"}`)}
                                                    disabled={isSaving}
                                                    onClick={(event) =>
                                                        void handleToggleActive(
                                                            event,
                                                            device
                                                        )
                                                    }
                                                >
                                                    {isSaving
                                                        ? "..."
                                                        : device.isActive
                                                            ? "Deactivate"
                                                            : "Activate"}
                                                </button>

                                                <button
                                                    type="button"
                                                    className={cx("table-action-button danger-button")}
                                                    disabled={isSaving}
                                                    onClick={(event) =>
                                                        void handleDelete(
                                                            event,
                                                            device
                                                        )
                                                    }
                                                >
                                                    Delete
                                                </button>
                                            </div>
                                        </td>
                                    </tr>
                                );
                            })}
                        </tbody>
                    </table>
                </div>
            )}
        </div>
    );
}
