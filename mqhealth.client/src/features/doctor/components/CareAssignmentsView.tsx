import { useCallback, useEffect, useState } from "react";
import type { DoctorCareAssignment } from "../types/doctor-dashboard.types";
import { getDoctorCareAssignments } from "../services/doctorDashboardService";
import CareAssignmentsTable from "./CareAssignmentsTable";
import CareAssignmentDetail from "./CareAssignmentDetail";
import Toast from "../../../shared/components/Toast";

interface Props {
    activeOnly: boolean;
}

export default function CareAssignmentsView({ activeOnly }: Props) {
    const [assignments, setAssignments] = useState<DoctorCareAssignment[]>([]);
    const [loading, setLoading] = useState(true);
    const [selected, setSelected] = useState<DoctorCareAssignment | null>(null);
    const [toastMsg, setToastMsg] = useState("");

    const showError = useCallback((msg: string) => {
        setToastMsg(msg);
        setTimeout(() => setToastMsg(""), 4000);
    }, []);

    useEffect(() => {
        setLoading(true);
        getDoctorCareAssignments(activeOnly).then((res) => {
            setLoading(false);
            if (res.success && res.data) setAssignments(res.data);
            else showError(res.message ?? "Failed to load care assignments.");
        });
    }, [activeOnly, showError]);

    if (selected) {
        return (
            <CareAssignmentDetail
                assignment={selected}
                onBack={() => setSelected(null)}
            />
        );
    }

    return (
        <div className="doctor-card">
            <CareAssignmentsTable
                data={assignments}
                isLoading={loading}
                onSelect={setSelected}
            />
            {toastMsg && <Toast message={toastMsg} type="error" />}
        </div>
    );
}
