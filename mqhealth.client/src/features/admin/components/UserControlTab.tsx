import { useState } from "react";
import AllUsersTable from "../../users/components/AllUsersTab";
import PendingUsersTable from "../../users/components/PendingUsersTab";

type UserControlInnerTab = "all-users" | "pending-users";

export default function UserControlTab() {
    const [activeTab, setActiveTab] =
        useState<UserControlInnerTab>("pending-users");

    return (
        <div>
            <div className="section-header">
                <div>
                    <h3>User Control</h3>
                    <p>
                        View users, review pending registrations, and manage access.
                    </p>
                </div>
            </div>

            <div className="subtabs">
                <button
                    type="button"
                    onClick={() => setActiveTab("all-users")}
                    className={`subtab-button ${activeTab === "all-users" ? "active" : ""
                        }`}
                >
                    All Users
                </button>

                <button
                    type="button"
                    onClick={() => setActiveTab("pending-users")}
                    className={`subtab-button ${activeTab === "pending-users" ? "active" : ""
                        }`}
                >
                    Pending Users
                </button>
            </div>

            {activeTab === "all-users" && <AllUsersTable />}
            {activeTab === "pending-users" && <PendingUsersTable />}
        </div>
    );
}