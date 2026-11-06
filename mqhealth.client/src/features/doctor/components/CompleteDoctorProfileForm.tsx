import { useState, type FormEvent } from "react";
import { completeDoctorProfile } from "../services/doctorService";
import DoctorProfileFields, {
    type DoctorProfileFormValues,
} from "./DoctorProfileFields";

interface CompleteDoctorProfileFormProps {
    onCompleted: () => void;
    onLogout: () => void;
}

export default function CompleteDoctorProfileForm({
    onCompleted,
    onLogout,
}: CompleteDoctorProfileFormProps) {
    const [values, setValues] = useState<DoctorProfileFormValues>({
        specialty: "",
        licenseNumber: "",
        biography: "",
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

            const result = await completeDoctorProfile({
                specialty: values.specialty.trim(),
                licenseNumber: values.licenseNumber.trim(),
                biography: values.biography.trim() || undefined,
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
            <h2>Doctor profile</h2>

            <p className="muted">
                Complete your doctor profile before entering the dashboard.
            </p>

            <form className="form" onSubmit={submit}>
                <DoctorProfileFields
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