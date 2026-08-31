import { useCallback, useEffect, useState } from "react";
import {
    assignDevicePatient,
    getDevices,
    getDevicesByPatientId,
    unassignDevicePatient,
} from "../../devices/services/deviceService";
import type { MedicalDevice } from "../../devices/types/device.types";
import { deviceTypeToString } from "../../devices/types/device.types";
import type { DashboardHospitalRef } from "../types/dashboard.types";

interface DashboardPatientDeviceAssignmentProps {
    patientProfileId: string;
    membershipHospitals: DashboardHospitalRef[];
    onToast: (message: string, type: "success" | "error") => void;
}

export default function DashboardPatientDeviceAssignment({
    patientProfileId,
    membershipHospitals,
    onToast,
}: DashboardPatientDeviceAssignmentProps) {
    const [hospitalId, setHospitalId] = useState(
        membershipHospitals[0]?.id ?? ""
    );

    const [assignedDevices, setAssignedDevices] = useState<MedicalDevice[]>(
        []
    );
    const [freeDevices, setFreeDevices] = useState<MedicalDevice[]>([]);
    const [loading, setLoading] = useState(false);
    const [actioningId, setActioningId] = useState<string | null>(null);

    const loadDevices = useCallback(async () => {
        if (!hospitalId) {
            setAssignedDevices([]);
            setFreeDevices([]);
            return;
        }

        setLoading(true);

        try {
            const [assignedResult, freeResult] = await Promise.all([
                getDevicesByPatientId(hospitalId, patientProfileId, {
                    pageSize: 100,
                }),
                getDevices(hospitalId, {
                    unassignedOnly: true,
                    pageSize: 100,
                }),
            ]);

            setAssignedDevices(assignedResult.items);
            setFreeDevices(freeResult.items);
        } catch {
            onToast("Failed to load devices for this hospital.", "error");
        } finally {
            setLoading(false);
        }
    }, [hospitalId, patientProfileId, onToast]);

    useEffect(() => {
        void loadDevices();
    }, [loadDevices]);

    async function handleAssign(deviceId: string) {
        setActioningId(deviceId);
        const result = await assignDevicePatient(
            hospitalId,
            deviceId,
            patientProfileId
        );
        setActioningId(null);

        if (result.success) {
            onToast(result.message, "success");
            void loadDevices();
        } else {
            onToast(result.message, "error");
        }
    }

    async function handleUnassign(deviceId: string) {
        setActioningId(deviceId);
        const result = await unassignDevicePatient(hospitalId, deviceId);
        setActioningId(null);

        if (result.success) {
            onToast(result.message, "success");
            void loadDevices();
        } else {
            onToast(result.message, "error");
        }
    }

    return (
        <div className="dash-detail-section">
            <div className="section-header">
                <div>
                    <h3>Devices</h3>
                    <p>
                        Assign or unassign medical devices for this patient,
                        scoped to one of their member hospitals.
                    </p>
                </div>

                {membershipHospitals.length > 0 && (
                    <div className="dash-filter-group">
                        <span className="dash-filter-label">Hospital</span>
                        <select
                            className="dash-select"
                            value={hospitalId}
                            onChange={(event) =>
                                setHospitalId(event.target.value)
                            }
                        >
                            {membershipHospitals.map((h) => (
                                <option key={h.id} value={h.id}>
                                    {h.name}
                                </option>
                            ))}
                        </select>
                    </div>
                )}
            </div>

            {membershipHospitals.length === 0 ? (
                <div className="dash-empty">
                    <p>This patient has no hospital memberships.</p>
                    <small>
                        Devices can only be assigned within a hospital the
                        patient belongs to.
                    </small>
                </div>
            ) : loading ? (
                <div className="dash-loading">Loading devices…</div>
            ) : (
                <div
                    style={{
                        display: "grid",
                        gridTemplateColumns: "1fr 1fr",
                        gap: 20,
                    }}
                >
                    <div>
                        <span className="dash-filter-label">
                            Assigned Devices ({assignedDevices.length})
                        </span>

                        {assignedDevices.length === 0 ? (
                            <p className="loading-text">
                                No devices assigned yet.
                            </p>
                        ) : (
                            <ul
                                style={{
                                    listStyle: "none",
                                    padding: 0,
                                    marginTop: 6,
                                }}
                            >
                                {assignedDevices.map((d) => (
                                    <li
                                        key={d.id}
                                        style={{
                                            display: "flex",
                                            alignItems: "center",
                                            justifyContent: "space-between",
                                            padding: "8px 0",
                                            borderBottom: "1px solid #e2e8f0",
                                        }}
                                    >
                                        <span>
                                            <strong>
                                                {d.name ?? d.deviceIdentifier}
                                            </strong>{" "}
                                            <small
                                                style={{ color: "#94a3b8" }}
                                            >
                                                (
                                                {deviceTypeToString(
                                                    d.deviceType
                                                )}
                                                )
                                            </small>
                                        </span>

                                        <button
                                            type="button"
                                            className="danger-button small-button"
                                            disabled={actioningId === d.id}
                                            onClick={() =>
                                                void handleUnassign(d.id)
                                            }
                                        >
                                            {actioningId === d.id
                                                ? "..."
                                                : "Unassign"}
                                        </button>
                                    </li>
                                ))}
                            </ul>
                        )}
                    </div>

                    <div>
                        <span className="dash-filter-label">
                            Free Devices in Hospital ({freeDevices.length})
                        </span>

                        {freeDevices.length === 0 ? (
                            <p className="loading-text">
                                No unassigned devices in this hospital.
                            </p>
                        ) : (
                            <ul
                                style={{
                                    listStyle: "none",
                                    padding: 0,
                                    marginTop: 6,
                                }}
                            >
                                {freeDevices.map((d) => (
                                    <li
                                        key={d.id}
                                        style={{
                                            display: "flex",
                                            alignItems: "center",
                                            justifyContent: "space-between",
                                            padding: "8px 0",
                                            borderBottom: "1px solid #e2e8f0",
                                        }}
                                    >
                                        <span>
                                            <strong>
                                                {d.name ?? d.deviceIdentifier}
                                            </strong>{" "}
                                            <small
                                                style={{ color: "#94a3b8" }}
                                            >
                                                (
                                                {deviceTypeToString(
                                                    d.deviceType
                                                )}
                                                )
                                            </small>
                                        </span>

                                        <button
                                            type="button"
                                            className="primary-button small-button"
                                            disabled={actioningId === d.id}
                                            onClick={() =>
                                                void handleAssign(d.id)
                                            }
                                        >
                                            {actioningId === d.id
                                                ? "..."
                                                : "Assign"}
                                        </button>
                                    </li>
                                ))}
                            </ul>
                        )}
                    </div>
                </div>
            )}
        </div>
    );
}
