import { useCallback, useEffect, useState } from "react";
import {
    deleteUser,
    getAllUsers,
    updateUserApproval,
} from "../services/usersService";
import type { User } from "../types/user.types";
import Toast from "../../../shared/components/Toast";

import "../styles/users.css";

type SortDirection = "asc" | "desc";

interface UserFilters {
    search: string;
    role: string;
    status: string;
    from: string;
    to: string;
}

export default function UsersTable() {
    const [users, setUsers] = useState<User[]>([]);

    const [filters, setFilters] = useState<UserFilters>({
        search: "",
        role: "",
        status: "",
        from: "",
        to: "",
    });

    const [appliedFilters, setAppliedFilters] = useState<UserFilters>({
        search: "",
        role: "",
        status: "",
        from: "",
        to: "",
    });

    const [sortBy, setSortBy] = useState("createdAt");
    const [sortDirection, setSortDirection] =
        useState<SortDirection>("desc");

    const [pageIndex, setPageIndex] = useState(0);
    const [pageSize] = useState(10);

    const [loading, setLoading] = useState(true);
    const [actionLoadingUserId, setActionLoadingUserId] =
        useState<string | null>(null);

    const [toastMessage, setToastMessage] = useState<string | null>(null);
    const [toastType, setToastType] =
        useState<"success" | "error">("success");

    const showToast = (
        message: string,
        type: "success" | "error"
    ) => {
        setToastMessage(message);
        setToastType(type);
    };

    const loadUsers = useCallback(async (showRefreshToast = false) => {
        try {
            setLoading(true);

            const data = await getAllUsers({
                search: appliedFilters.search,
                role: appliedFilters.role,
                status: appliedFilters.status,
                from: appliedFilters.from,
                to: appliedFilters.to,
                sortBy,
                sortDirection,
                pageIndex,
                pageSize,
            });

            setUsers(data);

            if (showRefreshToast) {
                showToast("Users refreshed successfully.", "success");
            }
        } catch (error) {
            const errorMessage =
                error instanceof Error
                    ? error.message
                    : "Could not load users.";

            showToast(errorMessage, "error");
        } finally {
            setLoading(false);
        }
    }, [
        appliedFilters,
        sortBy,
        sortDirection,
        pageIndex,
        pageSize,
    ]);

    function updateFilter(field: keyof UserFilters, value: string) {
        setFilters((current) => ({
            ...current,
            [field]: value,
        }));
    }

    function applyFilters() {
        setPageIndex(0);
        setAppliedFilters(filters);
    }

    function refreshUsers() {
        loadUsers(true);
    }

    function resetFilters() {
        const emptyFilters: UserFilters = {
            search: "",
            role: "",
            status: "",
            from: "",
            to: "",
        };

        setFilters(emptyFilters);
        setAppliedFilters(emptyFilters);
        setPageIndex(0);
        setSortBy("createdAt");
        setSortDirection("desc");
    }

    function handleSort(field: string) {
        setPageIndex(0);

        if (sortBy === field) {
            setSortDirection((current) =>
                current === "asc" ? "desc" : "asc"
            );
            return;
        }

        setSortBy(field);
        setSortDirection("asc");
    }

    function getSortIcon(field: string) {
        if (sortBy !== field) {
            return "↕";
        }

        return sortDirection === "asc" ? "↑" : "↓";
    }

    function getSortButtonClass(field: string) {
        return sortBy === field
            ? "sort-button active"
            : "sort-button";
    }

    function renderSortableHeader(label: string, field: string) {
        return (
            <button
                type="button"
                className={getSortButtonClass(field)}
                onClick={() => handleSort(field)}
            >
                <span>{label}</span>
                <span className="sort-icon">{getSortIcon(field)}</span>
            </button>
        );
    }

    function getBadgeClass(status: User["status"]) {
        if (status === "Approved") {
            return "success";
        }

        if (status === "Rejected") {
            return "danger";
        }

        return "warning";
    }

    async function handleApproval(user: User, accepted: boolean) {
        try {
            setActionLoadingUserId(user.id);

            const result =
                await updateUserApproval(user.id, accepted);

            showToast(result.message, result.success ? "success" : "error");

            await loadUsers();
        } catch (error) {
            const errorMessage =
                error instanceof Error
                    ? error.message
                    : "Could not update user approval.";

            showToast(errorMessage, "error");
        } finally {
            setActionLoadingUserId(null);
        }
    }

    async function handleDeleteUser(userId: string) {
        const confirmed = window.confirm(
            "Are you sure you want to delete this user?"
        );

        if (!confirmed) {
            return;
        }

        try {
            setActionLoadingUserId(userId);

            await deleteUser(userId);

            showToast("User deleted successfully.", "success");

            await loadUsers();
        } catch (error) {
            const errorMessage =
                error instanceof Error
                    ? error.message
                    : "Could not delete user.";

            showToast(errorMessage, "error");
        } finally {
            setActionLoadingUserId(null);
        }
    }

    useEffect(() => {
        const timeoutId = window.setTimeout(() => {
            loadUsers();
        }, 0);

        return () => {
            window.clearTimeout(timeoutId);
        };
    }, [loadUsers]);

    return (
        <div>
            <Toast
                message={toastMessage}
                type={toastType}
                onClose={() => setToastMessage(null)}
            />

            <div className="filters-panel">
                <div className="filter-group filter-search">
                    <label>Search</label>

                    <input
                        value={filters.search}
                        onChange={(e) =>
                            updateFilter("search", e.target.value)
                        }
                        placeholder="Search by name or email"
                    />
                </div>

                <div className="filter-group">
                    <label>Role</label>

                    <select
                        value={filters.role}
                        onChange={(e) =>
                            updateFilter("role", e.target.value)
                        }
                    >
                        <option value="">All roles</option>
                        <option value="Admin">Admin</option>
                        <option value="Doctor">Doctor</option>
                        <option value="Patient">Patient</option>
                    </select>
                </div>

                <div className="filter-group">
                    <label>Status</label>

                    <select
                        value={filters.status}
                        onChange={(e) =>
                            updateFilter("status", e.target.value)
                        }
                    >
                        <option value="">All statuses</option>
                        <option value="Pending">Pending</option>
                        <option value="Approved">Approved</option>
                        <option value="Rejected">Rejected</option>
                    </select>
                </div>

                <div className="filter-group">
                    <label>From</label>

                    <input
                        type="date"
                        value={filters.from}
                        onChange={(e) =>
                            updateFilter("from", e.target.value)
                        }
                    />
                </div>

                <div className="filter-group">
                    <label>To</label>

                    <input
                        type="date"
                        value={filters.to}
                        onChange={(e) =>
                            updateFilter("to", e.target.value)
                        }
                    />
                </div>

                <div className="filter-actions">
                    <button
                        type="button"
                        className="primary-button small-button"
                        onClick={applyFilters}
                        disabled={loading}
                    >
                        Apply
                    </button>

                    <button
                        type="button"
                        className="secondary-button small-button"
                        onClick={resetFilters}
                        disabled={loading}
                    >
                        Reset
                    </button>

                    <button
                        type="button"
                        className="refresh-icon-button"
                        onClick={refreshUsers}
                        disabled={loading}
                        title="Refresh users"
                        aria-label="Refresh users"
                    >
                        ↻
                    </button>
                </div>
            </div>

            {loading ? (
                <p className="loading-text">Loading users...</p>
            ) : users.length === 0 ? (
                <div className="empty-state">
                    <h3>No users found</h3>
                    <p>There are no users matching your filters.</p>
                </div>
            ) : (
                <div className="table-wrapper">
                    <table className="data-table">
                        <thead>
                            <tr>
                                <th>{renderSortableHeader("First Name", "firstName")}</th>
                                <th>{renderSortableHeader("Last Name", "lastName")}</th>
                                <th>{renderSortableHeader("Email", "email")}</th>
                                <th>{renderSortableHeader("Role", "role")}</th>
                                <th>Address</th>
                                <th>{renderSortableHeader("Status", "status")}</th>
                                <th>{renderSortableHeader("Created", "createdAt")}</th>
                                <th className="text-right">Approval</th>
                                <th className="text-right">Delete</th>
                            </tr>
                        </thead>

                        <tbody>
                            {users.map((user) => {
                                const isActionLoading =
                                    actionLoadingUserId === user.id;

                                return (
                                    <tr key={user.id}>
                                        <td>{user.firstName}</td>
                                        <td>{user.lastName}</td>
                                        <td>{user.email}</td>
                                        <td>{user.role}</td>
                                        <td>{user.homeAddress || "-"}</td>

                                        <td>
                                            <span
                                                className={`badge ${getBadgeClass(
                                                    user.status
                                                )}`}
                                            >
                                                {user.status}
                                            </span>
                                        </td>

                                        <td>
                                            {new Date(user.createdAt)
                                                .toLocaleDateString()}
                                        </td>

                                        <td className="text-right">
                                            <div className="table-actions">
                                                {user.status === "Pending" && (
                                                    <>
                                                        <button
                                                            type="button"
                                                            disabled={isActionLoading}
                                                            className="success-button"
                                                            onClick={() =>
                                                                handleApproval(user, true)
                                                            }
                                                        >
                                                            Accept
                                                        </button>

                                                        <button
                                                            type="button"
                                                            disabled={isActionLoading}
                                                            className="danger-button"
                                                            onClick={() =>
                                                                handleApproval(user, false)
                                                            }
                                                        >
                                                            Reject
                                                        </button>
                                                    </>
                                                )}

                                                {user.status === "Approved" && (
                                                    <button
                                                        type="button"
                                                        disabled={isActionLoading}
                                                        className="danger-button"
                                                        onClick={() =>
                                                            handleApproval(user, false)
                                                        }
                                                    >
                                                        Reject
                                                    </button>
                                                )}

                                                {user.status === "Rejected" && (
                                                    <button
                                                        type="button"
                                                        disabled={isActionLoading}
                                                        className="success-button"
                                                        onClick={() =>
                                                            handleApproval(user, true)
                                                        }
                                                    >
                                                        Accept
                                                    </button>
                                                )}
                                            </div>
                                        </td>

                                        <td className="text-right">
                                            <button
                                                type="button"
                                                disabled={isActionLoading}
                                                onClick={() =>
                                                    handleDeleteUser(user.id)
                                                }
                                                className="danger-button"
                                            >
                                                Delete
                                            </button>
                                        </td>
                                    </tr>
                                );
                            })}
                        </tbody>
                    </table>
                </div>
            )}

            <div className="pagination">
                <button
                    type="button"
                    disabled={pageIndex === 0 || loading}
                    onClick={() =>
                        setPageIndex((current) => Math.max(0, current - 1))
                    }
                    className="pagination-button"
                >
                    Previous
                </button>

                <span>Page {pageIndex + 1}</span>

                <button
                    type="button"
                    disabled={users.length < pageSize || loading}
                    onClick={() => setPageIndex((current) => current + 1)}
                    className="pagination-button"
                >
                    Next
                </button>
            </div>
        </div>
    );
}