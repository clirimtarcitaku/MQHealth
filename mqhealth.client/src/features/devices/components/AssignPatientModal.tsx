import { useCallback, useEffect, useRef, useState } from "react";
import {
    assignDevicePatient,
    getAssignablePatients,
    getDevicesByPatientId,
    unassignDevicePatient,
} from "../services/deviceService";
import type {
    AssignablePatient,
    MedicalDevice,
    MedicalDeviceDetail,
} from "../types/device.types";
import { deviceTypeToString } from "../types/device.types";

interface AssignPatientModalProps {
    open: boolean;
    hospitalId: string;
    device: MedicalDeviceDetail;
    onClose: () => void;
    onSaved: (message: string) => void;
    onError: (message: string) => void;
}

export default function AssignPatientModal({
    open,
    hospitalId,
    device,
    onClose,
    onSaved,
    onError,
}: AssignPatientModalProps) {
    const [patients, setPatients] = useState<AssignablePatient[]>([]);
    const [loadingPatients, setLoadingPatients] = useState(false);
    const [search, setSearch] = useState("");
    const searchTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

    const [selectedPatientId, setSelectedPatientId] = useState<string | null>(
        null
    );
    const [selectedPatientDevices, setSelectedPatientDevices] = useState<
        MedicalDevice[]
    >([]);
    const [loadingSelectedDevices, setLoadingSelectedDevices] =
        useState(false);

    const [assigning, setAssigning] = useState(false);
    const [unassigningCurrent, setUnassigningCurrent] = useState(false);
    const [unassigningDeviceId, setUnassigningDeviceId] = useState<
        string | null
    >(null);

    const loadPatients = useCallback(
        async (searchValue: string) => {
            setLoadingPatients(true);

            try {
                const result = await getAssignablePatients(
                    hospitalId,
                    searchValue || undefined
                );
                setPatients(result);
            } catch {
                onError("Failed to load patients for this hospital.");
            } finally {
                setLoadingPatients(false);
            }
        },
        [hospitalId, onError]
    );

    useEffect(() => {
        if (!open) {
            return;
        }

        setSearch("");
        setSelectedPatientId(null);
        setSelectedPatientDevices([]);
        void loadPatients("");
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [open, hospitalId]);

    function handleSearchChange(value: string) {
        setSearch(value);

        if (searchTimer.current) {
            clearTimeout(searchTimer.current);
        }

        searchTimer.current = setTimeout(() => {
            void loadPatients(value);
        }, 350);
    }

    async function handleSelectPatient(patientProfileId: string) {
        setSelectedPatientId(patientProfileId);
        setLoadingSelectedDevices(true);

        try {
            const result = await getDevicesByPatientId(
                hospitalId,
                patientProfileId
            );
            setSelectedPatientDevices(result.items);
        } catch {
            setSelectedPatientDevices([]);
        } finally {
            setLoadingSelectedDevices(false);
        }
    }

    async function handleAssign() {
        if (!selectedPatientId) {
            return;
        }

        setAssigning(true);
        const result = await assignDevicePatient(
            hospitalId,
            device.id,
            selectedPatientId
        );
        setAssigning(false);

        if (result.success) {
            onSaved(result.message);
        } else {
            onError(result.message);
        }
    }

    async function handleUnassignCurrent() {
        setUnassigningCurrent(true);
        const result = await unassignDevicePatient(hospitalId, device.id);
        setUnassigningCurrent(false);

        if (result.success) {
            onSaved(result.message);
        } else {
            onError(result.message);
        }
    }

    async function handleUnassignOtherDevice(otherDeviceId: string) {
        setUnassigningDeviceId(otherDeviceId);
        const result = await unassignDevicePatient(hospitalId, otherDeviceId);
        setUnassigningDeviceId(null);

        if (result.success) {
            setSelectedPatientDevices((current) =>
                current.filter((d) => d.id !== otherDeviceId)
            );
        } else {
            onError(result.message);
        }
    }

    if (!open) {
        return null;
    }

    return (
        <div className="entity-modal-backdrop">
            <div className="entity-modal">
                <div className="entity-modal-header">
                    <div>
                        <h2>Assign Patient</h2>
                        <p>
                            Choose which patient this device (
                            {device.name ?? device.deviceIdentifier}) belongs
                            to.
                        </p>
                    </div>

                    <button
                        type="button"
                        className="modal-close-button"
                        onClick={onClose}
                    >
                        ×
                    </button>
                </div>

                <div className="entity-modal-body">
                    <div className="form-grid" style={{ marginBottom: 16 }}>
                        <label>
                            Currently assigned to
                            <div
                                style={{
                                    display: "flex",
                                    alignItems: "center",
                                    gap: 10,
                                    marginTop: 4,
                                }}
                            >
                                {device.patientName ? (
                                    <>
                                        <span>{device.patientName}</span>
                                        <button
                                            type="button"
                                            className="danger-button small-button"
                                            onClick={handleUnassignCurrent}
                                            disabled={unassigningCurrent}
                                        >
                                            {unassigningCurrent
                                                ? "Unassigning..."
                                                : "Unassign"}
                                        </button>
                                    </>
                                ) : (
                                    <span style={{ color: "#94a3b8" }}>
                                        Not assigned
                                    </span>
                                )}
                            </div>
                        </label>
                    </div>

                    <label>
                        Search patients
                        <input
                            type="text"
                            value={search}
                            placeholder="Name, email, or MRN..."
                            onChange={(event) =>
                                handleSearchChange(event.target.value)
                            }
                        />
                    </label>

                    <div
                        className="device-table-wrapper"
                        style={{ marginTop: 10, maxHeight: 220 }}
                    >
                        {loadingPatients ? (
                            <p className="loading-text">
                                Loading patients...
                            </p>
                        ) : patients.length === 0 ? (
                            <p className="loading-text">
                                No patients found in this hospital.
                            </p>
                        ) : (
                            <table className="device-table">
                                <tbody>
                                    {patients.map((patient) => (
                                        <tr
                                            key={patient.profileId}
                                            className="clickable-row"
                                            onClick={() =>
                                                void handleSelectPatient(
                                                    patient.profileId
                                                )
                                            }
                                            style={{
                                                background:
                                                    selectedPatientId ===
                                                    patient.profileId
                                                        ? "rgba(59,130,246,0.12)"
                                                        : undefined,
                                            }}
                                        >
                                            <td>
                                                <input
                                                    type="radio"
                                                    readOnly
                                                    checked={
                                                        selectedPatientId ===
                                                        patient.profileId
                                                    }
                                                />
                                            </td>
                                            <td>
                                                <strong>
                                                    {patient.fullName}
                                                </strong>
                                            </td>
                                            <td>{patient.extra ?? "-"}</td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        )}
                    </div>

                    {selectedPatientId && (
                        <div style={{ marginTop: 16 }}>
                            <span className="dash-filter-label">
                                Devices already assigned to this patient
                            </span>

                            {loadingSelectedDevices ? (
                                <p className="loading-text">Loading...</p>
                            ) : selectedPatientDevices.length === 0 ? (
                                <p className="loading-text">
                                    This patient has no devices yet.
                                </p>
                            ) : (
                                <ul
                                    style={{
                                        listStyle: "none",
                                        padding: 0,
                                        marginTop: 6,
                                    }}
                                >
                                    {selectedPatientDevices.map((d) => (
                                        <li
                                            key={d.id}
                                            style={{
                                                display: "flex",
                                                alignItems: "center",
                                                justifyContent:
                                                    "space-between",
                                                padding: "6px 0",
                                                borderBottom:
                                                    "1px solid #e2e8f0",
                                            }}
                                        >
                                            <span>
                                                {d.name ?? d.deviceIdentifier}{" "}
                                                <small
                                                    style={{
                                                        color: "#94a3b8",
                                                    }}
                                                >
                                                    ({deviceTypeToString(
                                                        d.deviceType
                                                    )})
                                                </small>
                                            </span>

                                            {d.id !== device.id && (
                                                <button
                                                    type="button"
                                                    className="secondary-button small-button"
                                                    disabled={
                                                        unassigningDeviceId ===
                                                        d.id
                                                    }
                                                    onClick={() =>
                                                        void handleUnassignOtherDevice(
                                                            d.id
                                                        )
                                                    }
                                                >
                                                    {unassigningDeviceId ===
                                                    d.id
                                                        ? "Unassigning..."
                                                        : "Unassign"}
                                                </button>
                                            )}
                                        </li>
                                    ))}
                                </ul>
                            )}
                        </div>
                    )}

                    <div className="entity-modal-actions">
                        <button
                            type="button"
                            className="secondary-button"
                            onClick={onClose}
                        >
                            Cancel
                        </button>

                        <button
                            type="button"
                            className="primary-button"
                            disabled={
                                !selectedPatientId ||
                                assigning ||
                                selectedPatientId === device.patientProfileId
                            }
                            onClick={handleAssign}
                        >
                            {assigning ? "Assigning..." : "Assign Patient"}
                        </button>
                    </div>
                </div>
            </div>
        </div>
    );
}
