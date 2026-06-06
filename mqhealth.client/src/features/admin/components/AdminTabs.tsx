type AdminMainTab = "users" | "dashboard" | "settings";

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
            {tabs.map((tab) => {
                const isActive = activeTab === tab.id;

                return (
                    <button
                        key={tab.id}
                        type="button"
                        onClick={() => onTabChange(tab.id)}
                        className={`tab-button ${isActive ? "active" : ""}`}
                    >
                        {tab.label}
                    </button>
                );
            })}
        </div>
    );
}