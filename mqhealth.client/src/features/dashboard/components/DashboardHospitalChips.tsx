import type { DashboardHospitalRef } from "../types/dashboard.types";

import dashboardStyles from "../styles/dashboard.module.css";
import { moduleClasses } from "../../../shared/utils/cx";

const cx = moduleClasses(dashboardStyles);

interface DashboardHospitalChipsProps {
    hospitals: DashboardHospitalRef[];
}

export default function DashboardHospitalChips({
    hospitals,
}: DashboardHospitalChipsProps) {
    if (hospitals.length === 0) {
        return <span className={cx("dash-person-sub")}>-</span>;
    }

    return (
        <div className={cx("dash-chip-row")}>
            {hospitals.map((hospital) => (
                <span className={cx("dash-chip")} key={hospital.id}>
                    {hospital.name}
                </span>
            ))}
        </div>
    );
}
