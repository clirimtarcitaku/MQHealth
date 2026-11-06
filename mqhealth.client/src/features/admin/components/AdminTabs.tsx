import { NavLink } from "react-router-dom";

import adminStyles from "../styles/admin.module.css";
import { moduleClasses } from "../../../shared/utils/cx";

const cx = moduleClasses(adminStyles);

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
];

export default function AdminTabs() {
    return (
        <div className={cx("tabs scrollable-tabs")}>
            {tabs.map((tab) => (
                <NavLink
                    key={tab.path}
                    to={tab.path}
                    className={({ isActive }) =>
                        cx("tab-button", isActive && "active")
                    }
                >
                    {tab.label}
                </NavLink>
            ))}
        </div>
    );
}
