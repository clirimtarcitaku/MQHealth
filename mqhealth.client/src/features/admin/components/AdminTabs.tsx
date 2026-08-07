import { NavLink } from "react-router-dom";

const tabs: Array<{ path: string; label: string }> = [
    {
        path: "/admin/users",
        label: "User Control",
    },
    {
        path: "/admin/hospitals",
        label: "Hospitals",
    },
    {
        path: "/admin/devices",
        label: "Devices",
    },
    {
        path: "/admin/care",
        label: "Care Assignments",
    },
    {
        path: "/admin/dashboard",
        label: "Dashboard",
    },
    {
        path: "/admin/settings",
        label: "Settings",
    },
];

export default function AdminTabs() {
    return (
        <div className="tabs scrollable-tabs">
            {tabs.map((tab) => (
                <NavLink
                    key={tab.path}
                    to={tab.path}
                    className={({ isActive }) =>
                        `tab-button ${isActive ? "active" : ""}`
                    }
                >
                    {tab.label}
                </NavLink>
            ))}
        </div>
    );
}
