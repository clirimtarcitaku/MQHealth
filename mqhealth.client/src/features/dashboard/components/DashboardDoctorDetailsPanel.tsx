import { useCallback, useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { getDashboardDoctorById } from "../services/dashboardService";
import type { DashboardDoctor } from "../types/dashboard.types";
import DashboardHospitalChips from "./DashboardHospitalChips";
import DashboardDoctorPatientsTable from "./DashboardDoctorPatientsTable";

import dashboardStyles from "../styles/dashboard.module.css";
import adminStyles from "../../admin/styles/admin.module.css";
import { moduleClasses } from "../../../shared/utils/cx";

const cx = moduleClasses(dashboardStyles, adminStyles);

interface DashboardDoctorDetailsPanelProps {
    onToast: (message: string, type: "success" | "error") => void;
}

export default function DashboardDoctorDetailsPanel({
    onToast,
}: DashboardDoctorDetailsPanelProps) {
    const { doctorId } = useParams<{ doctorId: string }>();
    const navigate = useNavigate();

    const [doctor, setDoctor] = useState<DashboardDoctor | null>(null);
    const [loading, setLoading] = useState(true);

    const loadDoctor = useCallback(async () => {
        if (!doctorId) return;

        setLoading(true);
        const res = await getDashboardDoctorById(doctorId);

        if (res.success && res.data) {
            setDoctor(res.data);
        } else {
            onToast(res.message ?? "Failed to load doctor.", "error");
        }

        setLoading(false);
    }, [doctorId, onToast]);

    useEffect(() => {
        loadDoctor();
    }, [loadDoctor]);

    function onBack() {
        navigate("/admin/dashboard/doctors");
    }

    if (loading && !doctor) {
        return (
            <div className={cx("dash-detail-panel")}>
                <button type="button" className={cx("secondary-button")} onClick={onBack}>
                    ← Back to doctors
                </button>

                <p className={cx("dash-loading")}>Loading doctor details…</p>
            </div>
        );
    }

    if (!doctor) {
        return (
            <div className={cx("dash-detail-panel")}>
                <button type="button" className={cx("secondary-button")} onClick={onBack}>
                    ← Back to doctors
                </button>

                <div className={cx("dash-empty")}>
                    <p>Doctor not found</p>
                </div>
            </div>
        );
    }

    return (
        <div className={cx("dash-detail-panel")}>
            <button type="button" className={cx("secondary-button")} onClick={onBack}>
                ← Back to doctors
            </button>

            <div className={cx("dash-detail-header-card")}>
                <div>
                    <h2>{doctor.fullName}</h2>
                    <p>{doctor.specialty ?? "No specialty on file"}</p>
                </div>

                <div className={cx("dash-detail-meta")}>
                    <span>
                        <strong>Email:</strong> {doctor.email ?? "-"}
                    </span>

                    <span>
                        <strong>License:</strong> {doctor.licenseNumber ?? "-"}
                    </span>

                    <span>
                        <strong>Active Patients:</strong> {doctor.activePatientCount}
                    </span>
                </div>

                <div className={cx("dash-detail-hospitals")}>
                    <div>
                        <span className={cx("dash-filter-label")}>Assignment Hospitals</span>
                        <DashboardHospitalChips hospitals={doctor.assignmentHospitals} />
                    </div>

                    <div>
                        <span className={cx("dash-filter-label")}>Membership Hospitals</span>
                        <DashboardHospitalChips hospitals={doctor.membershipHospitals} />
                    </div>
                </div>
            </div>

            <div className={cx("dash-detail-section")}>
                <div className={cx("section-header")}>
                    <div>
                        <h3>Assigned Patients</h3>

                        <p>
                            Full care-assignment history for this doctor, active
                            and ended.
                        </p>
                    </div>
                </div>

                <DashboardDoctorPatientsTable
                    doctorProfileId={doctor.id}
                    onToast={onToast}
                />
            </div>
        </div>
    );
}
