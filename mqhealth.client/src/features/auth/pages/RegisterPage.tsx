import { useEffect, useState } from "react";
import { register } from "../services/authService";
import { UserRole } from "../../../types/UserRole";
import type { RegisterRequest } from "../types/RegisterRequest";
import { getHospitalLookups } from "../../hospitals/services/hospitalService";
import HospitalSelectorModal from "../../hospitals/components/HospitalSelectorModal";
import type { HospitalLookup } from "../../hospitals/types/hospital.types";
import "../../hospitals/styles/hospitals.css";

interface RegisterPageProps {
    onLoginClick: () => void;
}

type RegisterForm = {
    firstName: string;
    lastName: string;
    email: string;
    password: string;
    homeAddress: string;
    role: RegisterRequest["role"];
    hospitalId: string;
};

const PAGE_SIZE = 20;

export default function RegisterPage({
    onLoginClick,
}: RegisterPageProps) {
    const [form, setForm] = useState<RegisterForm>({
        firstName: "",
        lastName: "",
        email: "",
        password: "",
        homeAddress: "",
        role: UserRole.Patient,
        hospitalId: "",
    });

    const [showPassword, setShowPassword] = useState(false);
    const [showHospitalSelector, setShowHospitalSelector] =
        useState(false);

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
            await Promise.resolve();

            if (cancelled) {
                return;
            }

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
    }, [
        showHospitalSelector,
        hospitalSearch,
        hospitalPageIndex,
    ]);

    const updateField = (
        field:
            | "firstName"
            | "lastName"
            | "email"
            | "password"
            | "homeAddress",
        value: string
    ) => {
        setForm((currentForm) => ({
            ...currentForm,
            [field]: value,
        }));
    };

    const updateRole = (value: string) => {
        setForm((currentForm) => ({
            ...currentForm,
            role: Number(value) as RegisterRequest["role"],
        }));
    };

    const handleSelectHospital = (hospital: HospitalLookup) => {
        setForm((currentForm) => ({
            ...currentForm,
            hospitalId: hospital.id,
        }));

        setShowHospitalSelector(false);
    };

    const getSelectedHospitalName = (): string => {
        const hospital = hospitals.find(
            (currentHospital) =>
                currentHospital.id === form.hospitalId
        );

        return hospital
            ? `${hospital.name} (${hospital.code || "N/A"})`
            : "Select a hospital";
    };

    const submit = async (event: React.FormEvent) => {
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

            const request: RegisterRequest = {
                firstName: form.firstName.trim(),
                lastName: form.lastName.trim(),
                email: form.email.trim(),
                password: form.password,
                homeAddress: form.homeAddress.trim() || undefined,
                role: form.role,
                hospitalId: form.hospitalId,
            };

            const result = await register(request);

            setMessage(result.message);
            setSuccess(result.success);
        } catch {
            setMessage("Something went wrong while registering.");
            setSuccess(false);
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="card">
            <h2>Create account</h2>

            <p className="muted">
                Submit your registration request for admin approval.
            </p>

            <form className="form" onSubmit={submit}>
                <div className="form-group">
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

                <div className="form-group">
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

                <div className="form-group">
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

                <div className="form-group">
                    <label>Password</label>

                    <div className="password-input-wrapper">
                        <input
                            type={showPassword ? "text" : "password"}
                            value={form.password}
                            onChange={(event) =>
                                updateField(
                                    "password",
                                    event.target.value
                                )
                            }
                            required
                        />

                        <button
                            type="button"
                            className="password-toggle-button"
                            onClick={() =>
                                setShowPassword((current) => !current)
                            }
                            aria-label={
                                showPassword
                                    ? "Hide password"
                                    : "Show password"
                            }
                            title={
                                showPassword
                                    ? "Hide password"
                                    : "Show password"
                            }
                        >
                            {showPassword ? "🙈" : "👁"}
                        </button>
                    </div>
                </div>

                <div className="form-group">
                    <label>Address</label>

                    <input
                        value={form.homeAddress}
                        onChange={(event) =>
                            updateField(
                                "homeAddress",
                                event.target.value
                            )
                        }
                        placeholder="Enter your address"
                    />
                </div>

                <div className="form-group">
                    <label>Hospital</label>

                    <button
                        type="button"
                        className="hospital-selector-button"
                        onClick={() => setShowHospitalSelector(true)}
                        aria-invalid={!form.hospitalId}
                    >
                        {loadingHospitals ? (
                            "Loading hospitals..."
                        ) : form.hospitalId ? (
                            getSelectedHospitalName()
                        ) : (
                            <span className="placeholder">
                                Select a hospital
                            </span>
                        )}
                    </button>

                    {hospitalError && (
                        <div className="error-message">
                            {hospitalError}
                        </div>
                    )}
                </div>

                <div className="form-group">
                    <label>Role</label>

                    <select
                        value={form.role}
                        onChange={(event) =>
                            updateRole(event.target.value)
                        }
                        required
                    >
                        <option value={UserRole.Doctor}>Doctor</option>
                        <option value={UserRole.Patient}>Patient</option>
                    </select>
                </div>

                <button
                    className="primary-button"
                    type="submit"
                    disabled={loading}
                >
                    {loading ? "Registering..." : "Register"}
                </button>
            </form>

            {message && (
                <div className={`alert ${success ? "success" : "error"}`}>
                    {message}
                </div>
            )}

            <div className="auth-footer">
                Already have an account?{" "}

                <button
                    type="button"
                    className="link-button"
                    onClick={onLoginClick}
                >
                    Login
                </button>
            </div>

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
                    setHospitalPageIndex((currentPageIndex) =>
                        currentPageIndex + 1
                    )
                }
                hasMore={hospitals.length < totalHospitals}
            />
        </div>
    );
}