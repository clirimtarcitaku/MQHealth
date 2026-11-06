import { confirmDialog } from "../../../shared/components/confirmDialogStore";
import {
    useCallback,
    useEffect,
    useRef,
    useState,
} from "react";
import type { FormEvent } from "react";
import {
    deleteHospital,
    getHospitals,
} from "../services/hospitalService";
import type { HospitalList } from "../types/hospital.types";
import HospitalFormModal from "./HospitalFormModal";

import hospitalsStyles from "../styles/hospitals.module.css";
import usersStyles from "../../users/styles/users.module.css";
import { moduleClasses } from "../../../shared/utils/cx";

const cx = moduleClasses(hospitalsStyles, usersStyles);

type SortDirection = "asc" | "desc";
type BooleanFilter = "all" | "true" | "false";

interface HospitalsTableProps {
    onHospitalSelected: (hospitalId: string) => void;
    onToast: (message: string, type: "success" | "error") => void;
}

interface HospitalFilters {
    search: string;
    city: string;
    country: string;
    isActive: BooleanFilter;
}

const defaultSortBy = "name";
const defaultSortDirection: SortDirection = "asc";

function getDefaultFilters(): HospitalFilters {
    return {
        search: "",
        city: "",
        country: "",
        isActive: "all",
    };
}

function normalizeFilters(filters: HospitalFilters): HospitalFilters {
    return {
        search: filters.search.trim(),
        city: filters.city.trim(),
        country: filters.country.trim(),
        isActive: filters.isActive,
    };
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

export default function HospitalsTable({
    onHospitalSelected,
    onToast,
}: HospitalsTableProps) {
    const [hospitals, setHospitals] = useState<HospitalList[]>([]);
    const [formOpen, setFormOpen] = useState(false);
    const [loading, setLoading] = useState(false);
    const [savingId, setSavingId] = useState<string | null>(null);

    const [sortBy, setSortBy] = useState(defaultSortBy);
    const [sortDirection, setSortDirection] =
        useState<SortDirection>(defaultSortDirection);

    const [filters, setFilters] =
        useState<HospitalFilters>(() => getDefaultFilters());

    const [appliedFilters, setAppliedFilters] =
        useState<HospitalFilters>(() => getDefaultFilters());

    const latestRequestId = useRef(0);

    const fetchHospitals = useCallback(async () => {
        const requestId = latestRequestId.current + 1;
        latestRequestId.current = requestId;

        setLoading(true);

        try {
            const result = await getHospitals({
                search: appliedFilters.search || undefined,
                city: appliedFilters.city || undefined,
                country: appliedFilters.country || undefined,
                isActive: booleanFilterToValue(appliedFilters.isActive),
                sortBy,
                sortDirection,
                pageIndex: 0,
                pageSize: 100,
            });

            if (latestRequestId.current === requestId) {
                setHospitals(result);
            }
        } catch {
            if (latestRequestId.current === requestId) {
                onToast("Failed to load hospitals.", "error");
            }
        } finally {
            if (latestRequestId.current === requestId) {
                setLoading(false);
            }
        }
    }, [
        appliedFilters,
        sortBy,
        sortDirection,
        onToast,
    ]);

    useEffect(() => {
        fetchHospitals();
    }, [fetchHospitals]);

    function handleApplyFilters(event?: FormEvent<HTMLFormElement>) {
        event?.preventDefault();

        setAppliedFilters(normalizeFilters(filters));
    }

    function handleResetFilters() {
        const resetFilters = getDefaultFilters();

        setFilters(resetFilters);
        setAppliedFilters(resetFilters);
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

    function getSortIndicator(column: string) {
        if (sortBy !== column) {
            return "";
        }

        return sortDirection === "asc" ? " ↑" : " ↓";
    }

    function openCreateModal() {
        setFormOpen(true);
    }

    async function handleDelete(
        event: React.MouseEvent<HTMLButtonElement>,
        hospital: HospitalList
    ) {
        event.stopPropagation();

        const confirmed = await confirmDialog({
            title: "Delete hospital",
            message: `Are you sure you want to delete or deactivate ${hospital.name}?`,
            confirmLabel: "Delete",
            danger: true,
        });

        if (!confirmed) {
            return;
        }

        setSavingId(hospital.id);

        try {
            const result = await deleteHospital(hospital.id);

            if (result.success) {
                onToast(result.message, "success");
                await fetchHospitals();
            } else {
                onToast(result.message, "error");
            }
        } finally {
            setSavingId(null);
        }
    }

    return (
        <>
            <div className={cx("entity-toolbar hospital-entity-toolbar")}>
                <div>
                    <h3>Hospitals</h3>

                    <p>
                        Click a hospital row to open configuration and rooms.
                    </p>
                </div>

                <button
                    type="button"
                    className={cx("primary-button")}
                    onClick={openCreateModal}
                >
                    + Add Hospital
                </button>
            </div>

            <form
                className={cx("filters-panel hospital-filters-panel")}
                onSubmit={handleApplyFilters}
            >
                <div className={cx("filter-group")}>
                    <label htmlFor="hospital-search">Search</label>

                    <input
                        id="hospital-search"
                        type="text"
                        value={filters.search}
                        placeholder="Name, code, email..."
                        onChange={(event) =>
                            setFilters((current) => ({
                                ...current,
                                search: event.target.value,
                            }))
                        }
                    />
                </div>

                <div className={cx("filter-group")}>
                    <label htmlFor="hospital-city">City</label>

                    <input
                        id="hospital-city"
                        type="text"
                        value={filters.city}
                        placeholder="City"
                        onChange={(event) =>
                            setFilters((current) => ({
                                ...current,
                                city: event.target.value,
                            }))
                        }
                    />
                </div>

                <div className={cx("filter-group")}>
                    <label htmlFor="hospital-country">Country</label>

                    <input
                        id="hospital-country"
                        type="text"
                        value={filters.country}
                        placeholder="Country"
                        onChange={(event) =>
                            setFilters((current) => ({
                                ...current,
                                country: event.target.value,
                            }))
                        }
                    />
                </div>

                <div className={cx("filter-group")}>
                    <label htmlFor="hospital-status">Status</label>

                    <select
                        id="hospital-status"
                        value={filters.isActive}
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
                        onClick={fetchHospitals}
                        disabled={loading}
                        title="Refresh"
                        aria-label="Refresh hospitals"
                    >
                        ↻
                    </button>
                </div>
            </form>

            <div className={cx("table-wrapper hospital-table-wrapper")}>
                <table className={cx("data-table hospital-table")}>
                    <thead>
                        <tr>
                            <th onClick={() => handleSort("name")}>
                                Name{getSortIndicator("name")}
                            </th>

                            <th onClick={() => handleSort("code")}>
                                Code{getSortIndicator("code")}
                            </th>

                            <th onClick={() => handleSort("city")}>
                                City{getSortIndicator("city")}
                            </th>

                            <th onClick={() => handleSort("country")}>
                                Country{getSortIndicator("country")}
                            </th>

                            <th>Email</th>

                            <th onClick={() => handleSort("isActive")}>
                                Status{getSortIndicator("isActive")}
                            </th>

                            <th onClick={() => handleSort("createdAt")}>
                                Created{getSortIndicator("createdAt")}
                            </th>

                            <th className={cx("text-right")}>Actions</th>
                        </tr>
                    </thead>

                    <tbody data-refreshing={loading || undefined}>
                        {loading && hospitals.length === 0 ? (
                            <tr>
                                <td colSpan={8}>Loading hospitals...</td>
                            </tr>
                        ) : hospitals.length === 0 ? (
                            <tr>
                                <td colSpan={8}>No hospitals found.</td>
                            </tr>
                        ) : (
                            hospitals.map((hospital) => (
                                <tr
                                    key={hospital.id}
                                    className={cx("clickable-row")}
                                    onClick={() =>
                                        onHospitalSelected(hospital.id)
                                    }
                                    title="Click to open hospital details"
                                >
                                    <td>
                                        <strong>{hospital.name}</strong>
                                    </td>

                                    <td>{hospital.code}</td>
                                    <td>{hospital.city || "-"}</td>
                                    <td>{hospital.country || "-"}</td>
                                    <td>{hospital.email || "-"}</td>

                                    <td>
                                        <span
                                            className={cx(`badge ${hospital.isActive
                                                    ? "success"
                                                    : "danger"
                                                }`)}
                                        >
                                            {hospital.isActive
                                                ? "Active"
                                                : "Inactive"}
                                        </span>
                                    </td>

                                    <td>{formatDate(hospital.createdAt)}</td>

                                    <td className={cx("text-right")}>
                                        <button
                                            type="button"
                                            className={cx("danger-button")}
                                            onClick={(event) =>
                                                handleDelete(event, hospital)
                                            }
                                            disabled={savingId === hospital.id}
                                        >
                                            {savingId === hospital.id
                                                ? "Deleting..."
                                                : "Delete"}
                                        </button>
                                    </td>
                                </tr>
                            ))
                        )}
                    </tbody>
                </table>
            </div>

            {formOpen && (
                <HospitalFormModal
                    key="create-hospital"
                    open={formOpen}
                    hospital={null}
                    onClose={() => setFormOpen(false)}
                    onSaved={async (message) => {
                        setFormOpen(false);
                        onToast(message, "success");
                        await fetchHospitals();
                    }}
                    onError={(message) => onToast(message, "error")}
                />
            )}
        </>
    );
}