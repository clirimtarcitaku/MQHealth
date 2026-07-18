type AdminMainTab = "users" | "hospitals" | "devices" | "care" | "dashboard" | "settings";

interface AdminTabsProps {
    activeTab: AdminMainTab;
    onTabChange: (tab: AdminMainTab) => void;
}

export default function AdminTabs({
    activeTab,
    onTabChange,
}: AdminTabsProps) {
    const tabs: Array<{ id: AdminMainTab; label: string }> = [
        {
            id: "users",
            label: "User Control",
        },
        {
            id: "hospitals",
            label: "Hospitals",
        },
        {
            id: "devices",
            label: "Devices",
        },
        {
            id: "care",
            label: "Care Assignments",
        },
        {
            id: "dashboard",
            label: "Dashboard",
        },
        {
            id: "settings",
            label: "Settings",
        },
    ];

    return (
        <div className="tabs">
            {tabs.map((tab) => (
                <button
                    key={tab.id}
                    type="button"
                    onClick={() => onTabChange(tab.id)}
                    className={`tab-button ${activeTab === tab.id ? "active" : ""}`}
                >
                    {tab.label}
                </button>
            ))}
        </div>
    );
}