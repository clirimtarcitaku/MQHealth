import {
    useCallback,
    useEffect,
    useState,
} from "react";
import {
    deleteHospital,
    getHospitals,
} from "../services/hospitalService";
import type { HospitalList } from "../types/hospital.types";
import HospitalFormModal from "./HospitalFormModal";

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

    const [sortBy, setSortBy] = useState("name");
    const [sortDirection, setSortDirection] =
        useState<SortDirection>("asc");

    const [filters, setFilters] = useState<HospitalFilters>({
        search: "",
        city: "",
        country: "",
        isActive: "all",
    });

    const loadHospitals = useCallback(async () => {
        setLoading(true);

        try {
            const result = await getHospitals({
                search: filters.search || undefined,
                city: filters.city || undefined,
                country: filters.country || undefined,
                isActive: booleanFilterToValue(filters.isActive),
                sortBy,
                sortDirection,
                pageIndex: 0,
                pageSize: 100,
            });

            setHospitals(result);
        } catch {
            onToast("Failed to load hospitals.", "error");
        } finally {
            setLoading(false);
        }
    }, [filters, sortBy, sortDirection, onToast]);

    useEffect(() => {
        loadHospitals();
    }, [loadHospitals]);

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
            city: "",
            country: "",
            isActive: "all",
        });

        setSortBy("name");
        setSortDirection("asc");
    }

    function openCreateModal() {
        setFormOpen(true);
    }

    async function handleDelete(
        event: React.MouseEvent<HTMLButtonElement>,
        hospital: HospitalList
    ) {
        event.stopPropagation();

        const confirmed = window.confirm(
            `Are you sure you want to delete or deactivate ${hospital.name}?`
        );

        if (!confirmed) {
            return;
        }

        setSavingId(hospital.id);

        const result = await deleteHospital(hospital.id);

        if (result.success) {
            onToast(result.message, "success");
            await loadHospitals();
        } else {
            onToast(result.message, "error");
        }

        setSavingId(null);
    }

    return (
        <>
            <div className="entity-toolbar">
                <div>
                    <h3>Hospitals</h3>

                    <p>
                        Click a hospital row to open configuration and rooms.
                    </p>
                </div>

                <button
                    type="button"
                    className="primary-button"
                    onClick={openCreateModal}
                >
                    + Add Hospital
                </button>
            </div>

            <div className="filters-panel hospital-filters-panel">
                <div className="filter-group">
                    <label>Search</label>

                    <input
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

                <div className="filter-group">
                    <label>City</label>

                    <input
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

                <div className="filter-group">
                    <label>Country</label>

                    <input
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

                <div className="filter-group">
                    <label>Status</label>

                    <select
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

                <div className="filter-actions">
                    <button
                        type="button"
                        className="secondary-button small-button"
                        onClick={resetFilters}
                    >
                        Reset
                    </button>

                    <button
                        type="button"
                        className="refresh-icon-button"
                        onClick={loadHospitals}
                        disabled={loading}
                        title="Refresh"
                    >
                        ↻
                    </button>
                </div>
            </div>

            <div className="table-wrapper">
                <table className="data-table">
                    <thead>
                        <tr>
                            <th onClick={() => handleSort("name")}>Name</th>
                            <th onClick={() => handleSort("code")}>Code</th>
                            <th onClick={() => handleSort("city")}>City</th>
                            <th onClick={() => handleSort("country")}>Country</th>
                            <th>Email</th>
                            <th onClick={() => handleSort("isActive")}>Status</th>
                            <th onClick={() => handleSort("createdAt")}>Created</th>
                            <th className="text-right">Actions</th>
                        </tr>
                    </thead>

                    <tbody>
                        {loading ? (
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
                                    className="clickable-row"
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
                                            className={`badge ${hospital.isActive
                                                    ? "success"
                                                    : "danger"
                                                }`}
                                        >
                                            {hospital.isActive
                                                ? "Active"
                                                : "Inactive"}
                                        </span>
                                    </td>

                                    <td>{formatDate(hospital.createdAt)}</td>

                                    <td className="text-right">
                                        <button
                                            type="button"
                                            className="danger-button"
                                            onClick={(event) =>
                                                handleDelete(event, hospital)
                                            }
                                            disabled={savingId === hospital.id}
                                        >
                                            Delete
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
                        await loadHospitals();
                    }}
                    onError={(message) => onToast(message, "error")}
                />
            )}
        </>
    );
}