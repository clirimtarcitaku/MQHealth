import { useState } from "react";
import AdminTabs from "../components/AdminTabs";
import UserControlTab from "../components/UserControlTab";

type AdminMainTab = "users" | "dashboard" | "settings";

interface AdminPageProps {
    onLogout: () => void;
}

export default function AdminPage({ onLogout }: AdminPageProps) {
    const [activeTab, setActiveTab] = useState<AdminMainTab>("users");

    return (
        <div className="admin-shell">
            <aside className="admin-sidebar">
                <div className="admin-logo">MQ</div>

                <div>
                    <h1>MQ Health</h1>
                    <p>Admin Panel</p>
                </div>

                <button
                    type="button"
                    className="admin-logout-button"
                    onClick={onLogout}
                >
                    Logout
                </button>
            </aside>

            <main className="admin-main">
                <div className="admin-header">
                    <div>
                        <h2>Admin Dashboard</h2>
                        <p>
                            Manage users, approvals, and system settings.
                        </p>
                    </div>
                </div>

                <section className="admin-card">
                    <AdminTabs
                        activeTab={activeTab}
                        onTabChange={setActiveTab}
                    />

                    <div className="admin-content">
                        {activeTab === "users" && <UserControlTab />}

                        {activeTab === "dashboard" && (
                            <div className="empty-state">
                                <h3>Dashboard</h3>
                                <p>
                                    Dashboard statistics will be added here later.
                                </p>
                            </div>
                        )}

                        {activeTab === "settings" && (
                            <div className="empty-state">
                                <h3>Settings</h3>
                                <p>
                                    Admin settings will be added here later.
                                </p>
                            </div>
                        )}
                    </div>
                </section>
            </main>
        </div>
    );
}