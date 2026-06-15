import { useState, type FormEvent } from "react";
import { completeDoctorProfile } from "../services/doctorService";

interface CompleteDoctorProfileFormProps {
    onCompleted: () => void;
    onLogout: () => void;
}

export default function CompleteDoctorProfileForm({
    onCompleted,
    onLogout,
}: CompleteDoctorProfileFormProps) {
    const [specialty, setSpecialty] = useState("");
    const [licenseNumber, setLicenseNumber] = useState("");
    const [biography, setBiography] = useState("");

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
                specialty: specialty.trim(),
                licenseNumber: licenseNumber.trim(),
                biography: biography.trim() || undefined,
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
                <div className="form-group">
                    <label>Specialty</label>

                    <input
                        value={specialty}
                        onChange={(e) => setSpecialty(e.target.value)}
                        placeholder="Example: Cardiology"
                        required
                    />
                </div>

                <div className="form-group">
                    <label>License number</label>

                    <input
                        value={licenseNumber}
                        onChange={(e) =>
                            setLicenseNumber(e.target.value)
                        }
                        placeholder="Enter your medical license number"
                        required
                    />
                </div>

                <div className="form-group">
                    <label>Biography</label>

                    <textarea
                        value={biography}
                        onChange={(e) => setBiography(e.target.value)}
                        placeholder="Short professional biography"
                        rows={4}
                    />
                </div>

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