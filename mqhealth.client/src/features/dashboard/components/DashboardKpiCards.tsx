
import dashboardStyles from "../styles/dashboard.module.css";
import { moduleClasses } from "../../../shared/utils/cx";

const cx = moduleClasses(dashboardStyles);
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
        <div className={cx("dash-stats")}>
            {cards.map((card) => (
                <div className={cx("dash-stat-card")} key={card.label}>
                    <div className={cx(`dash-stat-icon ${card.tone ?? "slate"}`)}>
                        {card.icon}
                    </div>

                    <div className={cx("dash-stat-body")}>
                        <p>{card.value}</p>
                        <small>{card.label}</small>
                    </div>
                </div>
            ))}
        </div>
    );
}
