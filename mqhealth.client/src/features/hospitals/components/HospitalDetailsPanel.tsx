import {
    useCallback,
    useEffect,
    useState,
} from "react";
import {
    Navigate,
    Route,
    Routes,
    useLocation,
    useNavigate,
    useParams,
} from "react-router-dom";
import RoomsTable from "../../rooms/components/RoomsTable";
import { getHospitalById } from "../services/hospitalService";
import type { HospitalDetail } from "../types/hospital.types";
import HospitalConfigurationView from "./HospitalConfigurationView";
import HospitalFormModal from "./HospitalFormModal";

import hospitalsStyles from "../styles/hospitals.module.css";
import usersStyles from "../../users/styles/users.module.css";
import { moduleClasses } from "../../../shared/utils/cx";

const cx = moduleClasses(hospitalsStyles, usersStyles);

type HospitalDetailsTab = "configuration" | "rooms";
type EditMode = "details" | "configuration";

interface HospitalDetailsPanelProps {
    onToast: (message: string, type: "success" | "error") => void;
}

function formatDate(value: string) {
    return new Date(value).toLocaleDateString();
}

export default function HospitalDetailsPanel({
    onToast,
}: HospitalDetailsPanelProps) {
    const { hospitalId } = useParams<{ hospitalId: string }>();
    const navigate = useNavigate();
    const location = useLocation();

    const [hospital, setHospital] =
        useState<HospitalDetail | null>(null);

    const [loading, setLoading] = useState(false);
    const [editMode, setEditMode] = useState<EditMode | null>(null);

    const activeTab: HospitalDetailsTab = location.pathname.endsWith("/rooms")
        ? "rooms"
        : "configuration";

    const loadHospital = useCallback(async () => {
        if (!hospitalId) {
            return;
        }

        setLoading(true);

        try {
            const result = await getHospitalById(hospitalId);
            setHospital(result);
        } catch {
            onToast("Failed to load hospital details.", "error");
        } finally {
            setLoading(false);
        }
    }, [hospitalId, onToast]);

    useEffect(() => {
        loadHospital();
    }, [loadHospital]);

    function onBack() {
        navigate("/admin/hospitals");
    }

    function handleTabClick(tab: HospitalDetailsTab) {
        if (!hospital?.isActive) {
            onToast(
                "Activate the hospital before opening configuration or rooms.",
                "error"
            );
            return;
        }

        navigate(`/admin/hospitals/${hospitalId}/${tab}`);
    }

    if (loading && !hospital) {
        return (
            <div className={cx("hospital-details-panel")}>
                <button
                    type="button"
                    className={cx("secondary-button")}
                    onClick={onBack}
                >
                    ← Back to hospitals
                </button>

                <p className={cx("loading-text")}>Loading hospital details...</p>
            </div>
        );
    }

    if (!hospital) {
        return (
            <div className={cx("hospital-details-panel")}>
                <button
                    type="button"
                    className={cx("secondary-button")}
                    onClick={onBack}
                >
                    ← Back to hospitals
                </button>

                <div className={cx("empty-state")}>
                    <h3>Hospital not found</h3>
                    <p>Could not load selected hospital.</p>
                </div>
            </div>
        );
    }

    const tabsDisabled = !hospital.isActive;

    return (
        <div className={cx("hospital-details-panel")}>
            <div className={cx("hospital-details-topbar")}>
                <button
                    type="button"
                    className={cx("secondary-button")}
                    onClick={onBack}
                >
                    ← Back to hospitals
                </button>

                <button
                    type="button"
                    className={cx("primary-button")}
                    onClick={() => setEditMode("details")}
                >
                    Edit Hospital Details
                </button>
            </div>

            <div className={cx("hospital-details-header-card")}>
                <div>
                    <h2>{hospital.name}</h2>

                    <p>
                        {hospital.city || "-"}, {hospital.country || "-"}
                    </p>
                </div>

                <div className={cx("hospital-details-meta")}>
                    <span>
                        <strong>Code:</strong> {hospital.code}
                    </span>

                    <span>
                        <strong>Email:</strong> {hospital.email || "-"}
                    </span>

                    <span>
                        <strong>Status:</strong>{" "}
                        <span
                            className={cx(`badge ${hospital.isActive ? "success" : "danger"
                                }`)}
                        >
                            {hospital.isActive ? "Active" : "Inactive"}
                        </span>
                    </span>

                    <span>
                        <strong>Created:</strong>{" "}
                        {formatDate(hospital.createdAt)}
                    </span>
                </div>
            </div>

            {!hospital.isActive && (
                <div className={cx("inactive-warning")}>
                    This hospital is inactive. Configuration and rooms are
                    locked until the hospital is activated. You can still edit
                    hospital details to activate it again.
                </div>
            )}

            <div className={cx("details-tabs")}>
                <button
                    type="button"
                    className={cx(`details-tab-button ${activeTab === "configuration" ? "active" : ""
                        }`)}
                    onClick={() => handleTabClick("configuration")}
                    disabled={tabsDisabled}
                    title={
                        tabsDisabled
                            ? "Activate the hospital before opening configuration"
                            : "Open configuration"
                    }
                >
                    Configuration
                </button>

                <button
                    type="button"
                    className={cx(`details-tab-button ${activeTab === "rooms" ? "active" : ""
                        }`)}
                    onClick={() => handleTabClick("rooms")}
                    disabled={tabsDisabled}
                    title={
                        tabsDisabled
                            ? "Activate the hospital before opening rooms"
                            : "Open rooms"
                    }
                >
                    Rooms
                </button>
            </div>

            <div className={cx("details-tab-content")}>
                {tabsDisabled ? (
                    <div className={cx("empty-state")}>
                        <h3>Hospital is inactive</h3>

                        <p>
                            Activate this hospital from Edit Hospital Details
                            before managing configuration or rooms.
                        </p>
                    </div>
                ) : (
                    <Routes>
                        <Route
                            index
                            element={<Navigate to="configuration" replace />}
                        />

                        <Route
                            path="configuration"
                            element={
                                <HospitalConfigurationView
                                    hospital={hospital}
                                    onEdit={() => setEditMode("configuration")}
                                />
                            }
                        />

                        <Route
                            path="rooms"
                            element={
                                <RoomsTable
                                    hospital={{
                                        id: hospital.id,
                                        name: hospital.name,
                                        isActive: hospital.isActive,
                                    }}
                                    onToast={onToast}
                                />
                            }
                        />
                    </Routes>
                )}
            </div>

            {editMode && (
                <HospitalFormModal
                    key={`${hospital.id}-${editMode}`}
                    open={Boolean(editMode)}
                    mode={editMode}
                    hospital={hospital}
                    onClose={() => setEditMode(null)}
                    onSaved={(message, updatedHospital) => {
                        setEditMode(null);
                        onToast(message, "success");

                        if (updatedHospital) {
                            setHospital(updatedHospital);
                        } else {
                            loadHospital();
                        }
                    }}
                    onError={(message) => onToast(message, "error")}
                />
            )}
        </div>
    );
}
