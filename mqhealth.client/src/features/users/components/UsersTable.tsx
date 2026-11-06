import { confirmDialog } from "../../../shared/components/confirmDialogStore";
import {
    useCallback,
    useEffect,
    useRef,
    useState,
} from "react";
import {
    deleteUser,
    getAllUsers,
    resetUserPassword,
    updateUserStatus,
} from "../services/usersService";
import CreateUserModal from "./CreateUserModal";
import { generateTemporaryPassword } from "../../../shared/utils/password";
import type {
    User,
    UserRoleFilterValue,
    UserStatusFilterValue,
} from "../types/user.types";
import {
    UserRoleFilterValue as RoleValue,
    UserStatusFilterValue as StatusValue,
} from "../types/user.types";
import Toast from "../../../shared/components/Toast";

import usersStyles from "../styles/users.module.css";
import { moduleClasses } from "../../../shared/utils/cx";

const cx = moduleClasses(usersStyles);

type SortDirection = "asc" | "desc";

interface UserFilters {
    search: string;
    roles: UserRoleFilterValue[];
    statuses: UserStatusFilterValue[];
    from: string;
    to: string;
}

interface MultiSelectOption<TValue extends number> {
    label: string;
    value: TValue;
}

interface MultiSelectDropdownProps<TValue extends number> {
    label: string;
    placeholder: string;
    options: MultiSelectOption<TValue>[];
    selectedValues: TValue[];
    onChange: (values: TValue[]) => void;
}

function MultiSelectDropdown<TValue extends number>({
    label,
    placeholder,
    options,
    selectedValues,
    onChange,
}: MultiSelectDropdownProps<TValue>) {
    const wrapperRef = useRef<HTMLDivElement | null>(null);
    const [open, setOpen] = useState(false);

    const selectedLabels =
        options
            .filter((option) => selectedValues.includes(option.value))
            .map((option) => option.label);

    function toggleValue(value: TValue) {
        if (selectedValues.includes(value)) {
            onChange(
                selectedValues.filter(
                    (selectedValue) => selectedValue !== value
                )
            );
            return;
        }

        onChange([...selectedValues, value]);
    }

    function clearValues() {
        onChange([]);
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
        <div
            ref={wrapperRef}
            className={cx("filter-group multi-select-wrapper")}
        >
            <label>{label}</label>

            <button
                type="button"
                className={cx("multi-select-button")}
                onClick={() => setOpen((current) => !current)}
            >
                <span>
                    {selectedLabels.length > 0
                        ? selectedLabels.join(", ")
                        : placeholder}
                </span>

                <span className={cx("multi-select-arrow")}>
                    {open ? "▲" : "▼"}
                </span>
            </button>

            {open && (
                <div className={cx("multi-select-dropdown")}>
                    {options.map((option) => {
                        const checked =
                            selectedValues.includes(option.value);

                        return (
                            <label
                                key={option.value}
                                className={cx("multi-select-option")}
                            >
                                <input
                                    type="checkbox"
                                    checked={checked}
                                    onChange={() =>
                                        toggleValue(option.value)
                                    }
                                />

                                <span>{option.label}</span>
                            </label>
                        );
                    })}

                    <button
                        type="button"
                        className={cx("multi-select-clear")}
                        onClick={clearValues}
                        disabled={selectedValues.length === 0}
                    >
                        Clear
                    </button>
                </div>
            )}
        </div>
    );
}

export default function UsersTable() {
    const [users, setUsers] = useState<User[]>([]);
    const [totalCount, setTotalCount] = useState(0);

    const [filters, setFilters] = useState<UserFilters>({
        search: "",
        roles: [],
        statuses: [],
        from: "",
        to: "",
    });

    const [appliedFilters, setAppliedFilters] = useState<UserFilters>({
        search: "",
        roles: [],
        statuses: [],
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
    const [showCreateUserModal, setShowCreateUserModal] = useState(false);

    const [toastMessage, setToastMessage] = useState<string | null>(null);
    const [toastType, setToastType] =
        useState<"success" | "error">("success");

    const roleOptions: MultiSelectOption<UserRoleFilterValue>[] = [
        { label: "Admin", value: RoleValue.Admin },
        { label: "Doctor", value: RoleValue.Doctor },
        { label: "Patient", value: RoleValue.Patient },
    ];

    const statusOptions: MultiSelectOption<UserStatusFilterValue>[] = [
        { label: "Pending", value: StatusValue.Pending },
        { label: "Approved", value: StatusValue.Approved },
        { label: "Rejected", value: StatusValue.Rejected },
    ];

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
                roles: appliedFilters.roles,
                statuses: appliedFilters.statuses,
                from: appliedFilters.from,
                to: appliedFilters.to,
                sortBy,
                sortDirection,
                pageIndex,
                pageSize,
            });

            setUsers(data.items);
            setTotalCount(data.totalCount);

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

    function updateFilter<TKey extends keyof UserFilters>(
        field: TKey,
        value: UserFilters[TKey]
    ) {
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
            roles: [],
            statuses: [],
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
                className={cx(getSortButtonClass(field))}
                onClick={() => handleSort(field)}
            >
                <span>{label}</span>
                <span className={cx("sort-icon")}>{getSortIcon(field)}</span>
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

    function getStatusValue(status: User["status"]): UserStatusFilterValue {
        if (status === "Approved") {
            return StatusValue.Approved;
        }

        if (status === "Rejected") {
            return StatusValue.Rejected;
        }

        return StatusValue.Pending;
    }

    function formatDateTime(value: string) {
        return new Intl.DateTimeFormat(undefined, {
            year: "numeric",
            month: "2-digit",
            day: "2-digit",
            hour: "2-digit",
            minute: "2-digit",
        }).format(new Date(value));
    }

    async function handleStatusChange(
        user: User,
        status: UserStatusFilterValue
    ) {
        if (getStatusValue(user.status) === status) {
            return;
        }

        try {
            setActionLoadingUserId(user.id);

            const result =
                await updateUserStatus(user.id, status);

            showToast(result.message, result.success ? "success" : "error");

            await loadUsers();
        } catch (error) {
            const errorMessage =
                error instanceof Error
                    ? error.message
                    : "Could not update user status.";

            showToast(errorMessage, "error");
        } finally {
            setActionLoadingUserId(null);
        }
    }

    async function handleResetPassword(user: User) {
        const password = window.prompt(
            `Temporary password for ${user.email}. Copy it and give it to the user; they must change it at the next login.`,
            generateTemporaryPassword()
        );

        if (!password) {
            return;
        }

        try {
            setActionLoadingUserId(user.id);

            const result = await resetUserPassword(user.id, password);

            showToast(result.message, result.success ? "success" : "error");
        } finally {
            setActionLoadingUserId(null);
        }
    }

    async function handleDeleteUser(userId: string) {
        const confirmed = await confirmDialog({
            title: "Delete user",
            message: "Are you sure you want to delete this user? This cannot be undone.",
            confirmLabel: "Delete",
            danger: true,
        });

        if (!confirmed) {
            return;
        }

        try {
            setActionLoadingUserId(userId);

            const result = await deleteUser(userId);

            showToast(result.message, result.success ? "success" : "error");

            if (result.success) {
                await loadUsers();
            }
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

    function handleUserCreated() {
        setShowCreateUserModal(false);
        showToast("User created successfully.", "success");
        loadUsers();
    }

    return (
        <div>
            <Toast
                message={toastMessage}
                type={toastType}
                onClose={() => setToastMessage(null)}
            />

            <CreateUserModal
                open={showCreateUserModal}
                onClose={() => setShowCreateUserModal(false)}
                onCreated={handleUserCreated}
            />

            <div className={cx("table-header-actions")}>
                <button
                    type="button"
                    className={cx("primary-button small-button")}
                    onClick={() => setShowCreateUserModal(true)}
                >
                    Create user
                </button>
            </div>

            <div className={cx("filters-panel")}>
                <div className={cx("filter-group filter-search")}>
                    <label>Search</label>

                    <input
                        value={filters.search}
                        onChange={(e) =>
                            updateFilter("search", e.target.value)
                        }
                        placeholder="Search by name or email"
                    />
                </div>

                <MultiSelectDropdown
                    label="Roles"
                    placeholder="All roles"
                    options={roleOptions}
                    selectedValues={filters.roles}
                    onChange={(values) =>
                        updateFilter("roles", values)
                    }
                />

                <MultiSelectDropdown
                    label="Statuses"
                    placeholder="All statuses"
                    options={statusOptions}
                    selectedValues={filters.statuses}
                    onChange={(values) =>
                        updateFilter("statuses", values)
                    }
                />

                <div className={cx("filter-group")}>
                    <label>From date/time</label>

                    <input
                        type="datetime-local"
                        value={filters.from}
                        onChange={(e) =>
                            updateFilter("from", e.target.value)
                        }
                    />
                </div>

                <div className={cx("filter-group")}>
                    <label>To date/time</label>

                    <input
                        type="datetime-local"
                        value={filters.to}
                        onChange={(e) =>
                            updateFilter("to", e.target.value)
                        }
                    />
                </div>

                <div className={cx("filter-actions")}>
                    <button
                        type="button"
                        className={cx("primary-button small-button")}
                        onClick={applyFilters}
                        disabled={loading}
                    >
                        Apply
                    </button>

                    <button
                        type="button"
                        className={cx("secondary-button small-button")}
                        onClick={resetFilters}
                        disabled={loading}
                    >
                        Reset
                    </button>

                    <button
                        type="button"
                        className={cx("refresh-icon-button")}
                        onClick={refreshUsers}
                        disabled={loading}
                        title="Refresh users"
                        aria-label="Refresh users"
                    >
                        ↻
                    </button>
                </div>
            </div>

            {loading && users.length === 0 ? (
                <p className={cx("loading-text")}>Loading users...</p>
            ) : users.length === 0 ? (
                <div className={cx("empty-state")}>
                    <h3>No users found</h3>
                    <p>There are no users matching your filters.</p>
                </div>
            ) : (
                <div className={cx("table-wrapper")} data-refreshing={loading || undefined}>
                    <table className={cx("data-table")}>
                        <thead>
                            <tr>
                                <th>{renderSortableHeader("First Name", "firstName")}</th>
                                <th>{renderSortableHeader("Last Name", "lastName")}</th>
                                <th>{renderSortableHeader("Email", "email")}</th>
                                <th>{renderSortableHeader("Role", "role")}</th>
                                <th>Address</th>
                                <th>{renderSortableHeader("Status", "status")}</th>
                                <th>{renderSortableHeader("Created", "createdAt")}</th>
                                <th className={cx("text-right")}>Change Status</th>
                                <th className={cx("text-right")}>Delete</th>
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
                                                className={cx(`badge ${getBadgeClass(
                                                    user.status
                                                )}`)}
                                            >
                                                {user.status}
                                            </span>
                                        </td>

                                        <td>
                                            {formatDateTime(user.createdAt)}
                                        </td>

                                        <td className={cx("text-right")}>
                                            <select
                                                className={cx("status-select")}
                                                value={getStatusValue(user.status)}
                                                disabled={isActionLoading}
                                                onChange={(e) =>
                                                    handleStatusChange(
                                                        user,
                                                        Number(e.target.value) as UserStatusFilterValue
                                                    )
                                                }
                                            >
                                                <option value={StatusValue.Pending}>
                                                    Pending
                                                </option>

                                                <option value={StatusValue.Approved}>
                                                    Approved
                                                </option>

                                                <option value={StatusValue.Rejected}>
                                                    Rejected
                                                </option>
                                            </select>
                                        </td>

                                        <td className={cx("text-right")}>
                                            <div className={cx("row-actions")}>
                                                <button
                                                    type="button"
                                                    disabled={isActionLoading}
                                                    onClick={() =>
                                                        handleResetPassword(user)
                                                    }
                                                    className={cx("secondary-button")}
                                                >
                                                    Reset password
                                                </button>

                                                <button
                                                    type="button"
                                                    disabled={isActionLoading}
                                                    onClick={() =>
                                                        handleDeleteUser(user.id)
                                                    }
                                                    className={cx("danger-button")}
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

            <div className={cx("pagination")}>
                <button
                    type="button"
                    disabled={pageIndex === 0 || loading}
                    onClick={() =>
                        setPageIndex((current) => Math.max(0, current - 1))
                    }
                    className={cx("pagination-button")}
                >
                    Previous
                </button>

                <span>
                    Page {pageIndex + 1} of {Math.max(1, Math.ceil(totalCount / pageSize))}
                    {" "}({totalCount} {totalCount === 1 ? "user" : "users"})
                </span>

                <button
                    type="button"
                    disabled={(pageIndex + 1) * pageSize >= totalCount || loading}
                    onClick={() => setPageIndex((current) => current + 1)}
                    className={cx("pagination-button")}
                >
                    Next
                </button>
            </div>
        </div>
    );
}