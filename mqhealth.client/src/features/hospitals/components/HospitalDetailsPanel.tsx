import {
    useCallback,
    useEffect,
    useState,
} from "react";
import RoomsTable from "../../rooms/components/RoomsTable";
import { getHospitalById } from "../services/hospitalService";
import type { HospitalDetail } from "../types/hospital.types";
import HospitalConfigurationView from "./HospitalConfigurationView";
import HospitalFormModal from "./HospitalFormModal";

type HospitalDetailsTab = "configuration" | "rooms";
type EditMode = "details" | "configuration";

interface HospitalDetailsPanelProps {
    hospitalId: string;
    onBack: () => void;
    onToast: (message: string, type: "success" | "error") => void;
}

function formatDate(value: string) {
    return new Date(value).toLocaleDateString();
}

export default function HospitalDetailsPanel({
    hospitalId,
    onBack,
    onToast,
}: HospitalDetailsPanelProps) {
    const [hospital, setHospital] =
        useState<HospitalDetail | null>(null);

    const [activeTab, setActiveTab] =
        useState<HospitalDetailsTab>("configuration");

    const [loading, setLoading] = useState(false);
    const [editMode, setEditMode] = useState<EditMode | null>(null);

    const loadHospital = useCallback(async () => {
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

    if (loading && !hospital) {
        return (
            <div className="hospital-details-panel">
                <button
                    type="button"
                    className="secondary-button"
                    onClick={onBack}
                >
                    ← Back to hospitals
                </button>

                <p className="loading-text">Loading hospital details...</p>
            </div>
        );
    }

    if (!hospital) {
        return (
            <div className="hospital-details-panel">
                <button
                    type="button"
                    className="secondary-button"
                    onClick={onBack}
                >
                    ← Back to hospitals
                </button>

                <div className="empty-state">
                    <h3>Hospital not found</h3>
                    <p>Could not load selected hospital.</p>
                </div>
            </div>
        );
    }

    return (
        <div className="hospital-details-panel">
            <div className="hospital-details-topbar">
                <button
                    type="button"
                    className="secondary-button"
                    onClick={onBack}
                >
                    ← Back to hospitals
                </button>

                <button
                    type="button"
                    className="primary-button"
                    onClick={() => setEditMode("details")}
                >
                    Edit Hospital Details
                </button>
            </div>

            <div className="hospital-details-header-card">
                <div>
                    <h2>{hospital.name}</h2>

                    <p>
                        {hospital.city || "-"}, {hospital.country || "-"}
                    </p>
                </div>

                <div className="hospital-details-meta">
                    <span>
                        <strong>Code:</strong> {hospital.code}
                    </span>

                    <span>
                        <strong>Email:</strong> {hospital.email || "-"}
                    </span>

                    <span>
                        <strong>Status:</strong>{" "}
                        <span
                            className={`badge ${hospital.isActive ? "success" : "danger"
                                }`}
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
                <div className="inactive-warning">
                    This hospital is inactive. Configuration editing and room
                    creation are disabled until the hospital is activated.
                </div>
            )}

            <div className="details-tabs">
                <button
                    type="button"
                    className={`details-tab-button ${activeTab === "configuration" ? "active" : ""
                        }`}
                    onClick={() => setActiveTab("configuration")}
                >
                    Configuration
                </button>

                <button
                    type="button"
                    className={`details-tab-button ${activeTab === "rooms" ? "active" : ""
                        }`}
                    onClick={() => setActiveTab("rooms")}
                >
                    Rooms
                </button>
            </div>

            <div className="details-tab-content">
                {activeTab === "configuration" && (
                    <HospitalConfigurationView
                        hospital={hospital}
                        onEdit={() => {
                            if (!hospital.isActive) {
                                onToast(
                                    "Activate the hospital before editing configuration.",
                                    "error"
                                );
                                return;
                            }

                            setEditMode("configuration");
                        }}
                    />
                )}

                {activeTab === "rooms" && (
                    <RoomsTable
                        hospital={{
                            id: hospital.id,
                            name: hospital.name,
                            isActive: hospital.isActive,
                        }}
                        onToast={onToast}
                    />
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