import type { DashboardHospitalRef } from "../types/dashboard.types";

interface DashboardHospitalChipsProps {
    hospitals: DashboardHospitalRef[];
}

export default function DashboardHospitalChips({
    hospitals,
}: DashboardHospitalChipsProps) {
    if (hospitals.length === 0) {
        return <span className="dash-person-sub">-</span>;
    }

    return (
        <div className="dash-chip-row">
            {hospitals.map((hospital) => (
                <span className="dash-chip" key={hospital.id}>
                    {hospital.name}
                </span>
            ))}
        </div>
    );
}
