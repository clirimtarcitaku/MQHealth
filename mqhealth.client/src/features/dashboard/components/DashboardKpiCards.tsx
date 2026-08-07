interface DashboardKpiCard {
    icon: string;
    label: string;
    value: number | string;
    tone?: "green" | "blue" | "slate" | "amber";
}

interface DashboardKpiCardsProps {
    cards: DashboardKpiCard[];
}

export default function DashboardKpiCards({ cards }: DashboardKpiCardsProps) {
    return (
        <div className="dash-stats">
            {cards.map((card) => (
                <div className="dash-stat-card" key={card.label}>
                    <div className={`dash-stat-icon ${card.tone ?? "slate"}`}>
                        {card.icon}
                    </div>

                    <div className="dash-stat-body">
                        <p>{card.value}</p>
                        <small>{card.label}</small>
                    </div>
                </div>
            ))}
        </div>
    );
}
