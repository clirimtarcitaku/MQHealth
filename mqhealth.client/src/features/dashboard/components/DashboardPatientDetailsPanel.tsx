import { useCallback, useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { getDashboardPatientById } from "../services/dashboardService";
import type { DashboardPatient } from "../types/dashboard.types";
import DashboardHospitalChips from "./DashboardHospitalChips";
import DashboardPatientCareAssignmentsTable from "./DashboardPatientCareAssignmentsTable";
import DashboardPatientDeviceAssignment from "./DashboardPatientDeviceAssignment";

import dashboardStyles from "../styles/dashboard.module.css";
import adminStyles from "../../admin/styles/admin.module.css";
import { moduleClasses } from "../../../shared/utils/cx";

const cx = moduleClasses(dashboardStyles, adminStyles);

interface DashboardPatientDetailsPanelProps {
    onToast: (message: string, type: "success" | "error") => void;
}

function formatDob(value?: string) {
    if (!value) return "-";
    return new Date(value).toLocaleDateString();
}

export default function DashboardPatientDetailsPanel({
    onToast,
}: DashboardPatientDetailsPanelProps) {
    const { patientId } = useParams<{ patientId: string }>();
    const navigate = useNavigate();

    const [patient, setPatient] = useState<DashboardPatient | null>(null);
    const [loading, setLoading] = useState(true);

    const loadPatient = useCallback(async () => {
        if (!patientId) return;

        setLoading(true);
        const res = await getDashboardPatientById(patientId);

        if (res.success && res.data) {
            setPatient(res.data);
        } else {
            onToast(res.message ?? "Failed to load patient.", "error");
        }

        setLoading(false);
    }, [patientId, onToast]);

    useEffect(() => {
        loadPatient();
    }, [loadPatient]);

    function onBack() {
        navigate("/admin/dashboard/patients");
    }

    if (loading && !patient) {
        return (
            <div className={cx("dash-detail-panel")}>
                <button type="button" className={cx("secondary-button")} onClick={onBack}>
                    ← Back to patients
                </button>

                <p className={cx("dash-loading")}>Loading patient details…</p>
            </div>
        );
    }

    if (!patient) {
        return (
            <div className={cx("dash-detail-panel")}>
                <button type="button" className={cx("secondary-button")} onClick={onBack}>
                    ← Back to patients
                </button>

                <div className={cx("dash-empty")}>
                    <p>Patient not found</p>
                </div>
            </div>
        );
    }

    return (
        <div className={cx("dash-detail-panel")}>
            <button type="button" className={cx("secondary-button")} onClick={onBack}>
                ← Back to patients
            </button>

            <div className={cx("dash-detail-header-card")}>
                <div>
                    <h2>{patient.fullName}</h2>
                    <p>MRN: {patient.mrn ?? "-"} · CSN: {patient.csn ?? "-"}</p>
                </div>

                <div className={cx("dash-detail-meta")}>
                    <span>
                        <strong>Email:</strong> {patient.email ?? "-"}
                    </span>

                    <span>
                        <strong>Date of Birth:</strong> {formatDob(patient.dateOfBirth)}
                    </span>

                    <span>
                        <strong>Gender:</strong> {patient.gender ?? "-"}
                    </span>

                    <span>
                        <strong>Active Doctors:</strong> {patient.activeDoctorCount}
                    </span>
                </div>

                <div className={cx("dash-detail-hospitals")}>
                    <div>
                        <span className={cx("dash-filter-label")}>Assignment Hospitals</span>
                        <DashboardHospitalChips hospitals={patient.assignmentHospitals} />
                    </div>

                    <div>
                        <span className={cx("dash-filter-label")}>Membership Hospitals</span>
                        <DashboardHospitalChips hospitals={patient.membershipHospitals} />
                    </div>
                </div>
            </div>

            <div className={cx("dash-detail-section")}>
                <div className={cx("section-header")}>
                    <div>
                        <h3>Care Assignments</h3>

                        <p>
                            Full care-assignment history for this patient, active
                            and ended.
                        </p>
                    </div>
                </div>

                <DashboardPatientCareAssignmentsTable
                    patientProfileId={patient.id}
                    onToast={onToast}
                />
            </div>

            <DashboardPatientDeviceAssignment
                patientProfileId={patient.id}
                membershipHospitals={patient.membershipHospitals}
                onToast={onToast}
            />
        </div>
    );
}
