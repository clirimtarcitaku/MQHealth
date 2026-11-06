import { useEffect, useState } from "react";
import { createUser } from "../services/usersService";
import { generateTemporaryPassword } from "../../../shared/utils/password";
import { UserRoleFilterValue } from "../types/user.types";
import { getHospitalLookups } from "../../hospitals/services/hospitalService";
import HospitalSelectorModal from "../../hospitals/components/HospitalSelectorModal";
import type { HospitalLookup } from "../../hospitals/types/hospital.types";
import hospitalsStyles from "../../hospitals/styles/hospitals.module.css";
import Modal, { ModalBody } from "../../../shared/components/Modal";
import { moduleClasses } from "../../../shared/utils/cx";

const cx = moduleClasses(hospitalsStyles);

interface CreateUserModalProps {
    open: boolean;
    onClose: () => void;
    onCreated: () => void;
}

type CreateUserForm = {
    firstName: string;
    lastName: string;
    email: string;
    password: string;
    homeAddress: string;
    role: UserRoleFilterValue;
    hospitalId: string;
};

const PAGE_SIZE = 20;

const initialForm: CreateUserForm = {
    firstName: "",
    lastName: "",
    email: "",
    password: "",
    homeAddress: "",
    role: UserRoleFilterValue.Patient,
    hospitalId: "",
};

export default function CreateUserModal({
    open,
    onClose,
    onCreated,
}: CreateUserModalProps) {
    const [form, setForm] = useState<CreateUserForm>(initialForm);
    const [showHospitalSelector, setShowHospitalSelector] = useState(false);

    const [hospitals, setHospitals] = useState<HospitalLookup[]>([]);
    const [availableHospitalNames, setAvailableHospitalNames] =
        useState<string[]>([]);
    const [totalHospitals, setTotalHospitals] = useState(0);

    const [loadingHospitals, setLoadingHospitals] = useState(false);
    const [hospitalError, setHospitalError] = useState<string | null>(null);

    const [hospitalSearch, setHospitalSearch] = useState("");
    const [selectedHospitalName, setSelectedHospitalName] = useState("");
    const [hospitalPageIndex, setHospitalPageIndex] = useState(0);

    const [message, setMessage] = useState("");
    const [success, setSuccess] = useState<boolean | null>(null);
    const [loading, setLoading] = useState(false);

    useEffect(() => {
        if (!showHospitalSelector) {
            return;
        }

        let cancelled = false;

        async function loadHospitals() {
            try {
                setLoadingHospitals(true);
                setHospitalError(null);

                const response = await getHospitalLookups(
                    hospitalSearch || undefined,
                    hospitalPageIndex,
                    PAGE_SIZE
                );

                if (cancelled) {
                    return;
                }

                if (hospitalPageIndex === 0) {
                    setHospitals(response.hospitals);
                } else {
                    setHospitals((currentHospitals) => [
                        ...currentHospitals,
                        ...response.hospitals,
                    ]);
                }

                setAvailableHospitalNames(response.availableNames);
                setTotalHospitals(response.totalCount);
            } catch {
                if (!cancelled) {
                    setHospitalError(
                        "Failed to load hospitals. Please try again."
                    );
                }
            } finally {
                if (!cancelled) {
                    setLoadingHospitals(false);
                }
            }
        }

        void loadHospitals();

        return () => {
            cancelled = true;
        };
    }, [showHospitalSelector, hospitalSearch, hospitalPageIndex]);

    if (!open) {
        return null;
    }

    function updateField(
        field: "firstName" | "lastName" | "email" | "password" | "homeAddress",
        value: string
    ) {
        setForm((currentForm) => ({
            ...currentForm,
            [field]: value,
        }));
    }

    function updateRole(value: string) {
        setForm((currentForm) => ({
            ...currentForm,
            role: Number(value) as UserRoleFilterValue,
        }));
    }

    function handleSelectHospital(hospital: HospitalLookup) {
        setForm((currentForm) => ({
            ...currentForm,
            hospitalId: hospital.id,
        }));

        setShowHospitalSelector(false);
    }

    function getSelectedHospitalName(): string {
        const hospital = hospitals.find(
            (currentHospital) => currentHospital.id === form.hospitalId
        );

        return hospital
            ? `${hospital.name} (${hospital.code || "N/A"})`
            : "Select a hospital";
    }

    function resetForm() {
        setForm(initialForm);
        setMessage("");
        setSuccess(null);
    }

    function handleClose() {
        resetForm();
        onClose();
    }

    async function submit(event: React.FormEvent) {
        event.preventDefault();

        if (!form.hospitalId) {
            setMessage("Please select a hospital.");
            setSuccess(false);
            return;
        }

        try {
            setLoading(true);
            setMessage("");
            setSuccess(null);

            const result = await createUser({
                firstName: form.firstName.trim(),
                lastName: form.lastName.trim(),
                email: form.email.trim(),
                password: form.password,
                homeAddress: form.homeAddress.trim() || undefined,
                role: form.role,
                hospitalId: form.hospitalId,
            });

            setMessage(result.message);
            setSuccess(result.success);

            if (result.success) {
                resetForm();
                onCreated();
            }
        } catch {
            setMessage("Something went wrong while creating the user.");
            setSuccess(false);
        } finally {
            setLoading(false);
        }
    }

    return (
        <>
        <Modal
            open={open}
            title="Create user"
            description="The user can log in right away with the initial password you set here, and must change it on first login."
            busy={loading}
            onClose={handleClose}
        >
            <ModalBody>
                <form className={cx("form")} onSubmit={submit}>
                    <div className={cx("form-group")}>
                        <label>First name</label>

                        <input
                            value={form.firstName}
                            onChange={(event) =>
                                updateField(
                                    "firstName",
                                    event.target.value
                                )
                            }
                            required
                        />
                    </div>

                    <div className={cx("form-group")}>
                        <label>Last name</label>

                        <input
                            value={form.lastName}
                            onChange={(event) =>
                                updateField(
                                    "lastName",
                                    event.target.value
                                )
                            }
                            required
                        />
                    </div>

                    <div className={cx("form-group")}>
                        <label>Email</label>

                        <input
                            type="email"
                            value={form.email}
                            onChange={(event) =>
                                updateField("email", event.target.value)
                            }
                            required
                        />
                    </div>

                    <div className={cx("form-group")}>
                        <label>Initial password</label>

                        <div className={cx("password-input-wrapper")}>
                            <input
                                type="text"
                                value={form.password}
                                onChange={(event) =>
                                    updateField("password", event.target.value)
                                }
                                minLength={8}
                                autoComplete="new-password"
                                placeholder="At least 8 characters"
                                required
                            />

                            <button
                                type="button"
                                className={cx("secondary-button")}
                                onClick={() =>
                                    updateField("password", generateTemporaryPassword())
                                }
                            >
                                Generate
                            </button>
                        </div>

                        <small className={cx("muted")}>
                            Share it with the user. They must change it at
                            their first login.
                        </small>
                    </div>

                    <div className={cx("form-group")}>
                        <label>Address</label>

                        <input
                            value={form.homeAddress}
                            onChange={(event) =>
                                updateField(
                                    "homeAddress",
                                    event.target.value
                                )
                            }
                            placeholder="Enter address"
                        />
                    </div>

                    <div className={cx("form-group")}>
                        <label>Hospital</label>

                        <button
                            type="button"
                            className={cx("hospital-selector-button")}
                            onClick={() => setShowHospitalSelector(true)}
                            aria-invalid={!form.hospitalId}
                        >
                            {loadingHospitals ? (
                                "Loading hospitals..."
                            ) : form.hospitalId ? (
                                getSelectedHospitalName()
                            ) : (
                                <span className={cx("placeholder")}>
                                    Select a hospital
                                </span>
                            )}
                        </button>

                        {hospitalError && (
                            <div className={cx("error-message")}>
                                {hospitalError}
                            </div>
                        )}
                    </div>

                    <div className={cx("form-group")}>
                        <label>Role</label>

                        <select
                            value={form.role}
                            onChange={(event) =>
                                updateRole(event.target.value)
                            }
                            required
                        >
                            <option value={UserRoleFilterValue.Doctor}>
                                Doctor
                            </option>

                            <option value={UserRoleFilterValue.Patient}>
                                Patient
                            </option>
                        </select>
                    </div>

                    <button
                        className={cx("primary-button")}
                        type="submit"
                        disabled={loading}
                    >
                        {loading ? "Creating..." : "Create user"}
                    </button>
                </form>

                {message && (
                    <div className={cx(`alert ${success ? "success" : "error"}`)}>
                        {message}
                    </div>
                )}
            </ModalBody>
        </Modal>

        <HospitalSelectorModal
            open={showHospitalSelector}
            onClose={() => {
                setShowHospitalSelector(false);
                setHospitalSearch("");
                setSelectedHospitalName("");
                setHospitalPageIndex(0);
            }}
            onSelectHospital={handleSelectHospital}
            hospitals={hospitals}
            availableNames={availableHospitalNames}
            totalCount={totalHospitals}
            loading={loadingHospitals}
            searchTerm={hospitalSearch}
            onSearchChange={(search) => {
                setHospitalSearch(search);
                setHospitalPageIndex(0);
            }}
            selectedName={selectedHospitalName}
            onSelectedNameChange={(name) => {
                setSelectedHospitalName(name);
                setHospitalPageIndex(0);
            }}
            onLoadMore={() =>
                setHospitalPageIndex((currentPageIndex) => currentPageIndex + 1)
            }
            hasMore={hospitals.length < totalHospitals}
        />
        </>
    );
}
