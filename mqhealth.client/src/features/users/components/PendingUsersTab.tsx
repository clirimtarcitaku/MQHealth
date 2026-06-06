import { useEffect, useState } from "react";
import { deleteUser, getPendingUsers } from "../services/usersService";
import type { User } from "../types/user.types";

export default function PendingUsersTable() {
    const [users, setUsers] = useState<User[]>([]);
    const [pageIndex, setPageIndex] = useState(0);
    const [pageSize] = useState(10);
    const [loading, setLoading] = useState(true);
    const [actionLoadingUserId, setActionLoadingUserId] =
        useState<string | null>(null);
    const [error, setError] = useState<string | null>(null);

    async function loadPendingUsers() {
        try {
            setLoading(true);
            setError(null);

            const data = await getPendingUsers({
                pageIndex,
                pageSize,
            });

            setUsers(data);
        } catch (error) {
            const message =
                error instanceof Error
                    ? error.message
                    : "Could not load pending users.";

            setError(message);
        } finally {
            setLoading(false);
        }
    }

    async function handleDeleteUser(userId: string) {
        const confirmed = window.confirm(
            "Are you sure you want to delete this pending user?"
        );

        if (!confirmed) {
            return;
        }

        try {
            setActionLoadingUserId(userId);
            setError(null);

            await deleteUser(userId);

            setUsers((currentUsers) =>
                currentUsers.filter((user) => user.id !== userId)
            );
        } catch (error) {
            const message =
                error instanceof Error ? error.message : "Could not delete user.";

            setError(message);
        } finally {
            setActionLoadingUserId(null);
        }
    }

    useEffect(() => {
        loadPendingUsers();
    }, [pageIndex]);

    if (loading) {
        return <p className="loading-text">Loading pending users...</p>;
    }

    return (
        <div>
            {error && (
                <div className="alert error">
                    {error}
                </div>
            )}

            {users.length === 0 ? (
                <div className="empty-state">
                    <h3>No pending users found</h3>
                    <p>There are no pending registration requests.</p>
                </div>
            ) : (
                <div className="table-wrapper">
                    <table className="data-table">
                        <thead>
                            <tr>
                                <th>Name</th>
                                <th>Email</th>
                                <th>Role</th>
                                <th>Address</th>
                                <th>Created</th>
                                <th className="text-right">Actions</th>
                            </tr>
                        </thead>

                        <tbody>
                            {users.map((user) => {
                                const isDeleting = actionLoadingUserId === user.id;

                                return (
                                    <tr key={user.id}>
                                        <td>
                                            {user.firstName} {user.lastName}
                                        </td>

                                        <td>{user.email}</td>

                                        <td>{user.role}</td>

                                        <td>{user.homeAddress || "-"}</td>

                                        <td>
                                            {new Date(user.createdAt).toLocaleDateString()}
                                        </td>

                                        <td className="text-right">
                                            <button
                                                type="button"
                                                disabled={isDeleting}
                                                onClick={() => handleDeleteUser(user.id)}
                                                className="danger-button"
                                            >
                                                {isDeleting ? "Deleting..." : "Delete"}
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