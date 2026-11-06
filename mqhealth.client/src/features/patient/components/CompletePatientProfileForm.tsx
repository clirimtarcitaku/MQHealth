import { useState, type FormEvent } from "react";
import { completePatientProfile } from "../services/patientService";
import type { Gender as GenderType } from "../types/patient.types";
import PatientProfileFields, {
    type PatientProfileFormValues,
} from "./PatientProfileFields";

interface CompletePatientProfileFormProps {
    onCompleted: () => void;
    onLogout: () => void;
}

export default function CompletePatientProfileForm({
    onCompleted,
    onLogout,
}: CompletePatientProfileFormProps) {
    const [values, setValues] = useState<PatientProfileFormValues>({
        dateOfBirth: "",
        gender: "",
        emergencyContactName: "",
        emergencyContactPhone: "",
    });

    const [message, setMessage] = useState("");
    const [success, setSuccess] = useState<boolean | null>(null);
    const [loading, setLoading] = useState(false);

    const submit = async (e: FormEvent) => {
        e.preventDefault();

        try {
            setLoading(true);
            setMessage("");
            setSuccess(null);

            const result = await completePatientProfile({
                dateOfBirth: values.dateOfBirth,
                gender: Number(values.gender) as GenderType,
                emergencyContactName: values.emergencyContactName.trim(),
                emergencyContactPhone: values.emergencyContactPhone.trim(),
            });

            setMessage(result.message);
            setSuccess(result.success);

            if (result.success) {
                onCompleted();
            }
        } catch {
            setMessage("Something went wrong while completing profile.");
            setSuccess(false);
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="card">
            <h2>Patient profile</h2>

            <p className="muted">
                Complete your patient profile before entering the dashboard.
            </p>

            <form className="form" onSubmit={submit}>
                <PatientProfileFields
                    values={values}
                    onChange={(field, value) =>
                        setValues((current) => ({ ...current, [field]: value }))
                    }
                />

                <button
                    className="primary-button"
                    type="submit"
                    disabled={loading}
                >
                    {loading ? "Saving..." : "Complete profile"}
                </button>
            </form>

            {message && (
                <div className={`alert ${success ? "success" : "error"}`}>
                    {message}
                </div>
            )}

            <div className="auth-footer">
                <button
                    type="button"
                    className="link-button"
                    onClick={onLogout}
                >
                    Logout
                </button>
            </div>
        </div>
    );
}