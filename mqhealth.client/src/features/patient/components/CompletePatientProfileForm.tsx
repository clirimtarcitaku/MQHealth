import { useState, type FormEvent } from "react";
import { completePatientProfile } from "../services/patientService";
import { Gender } from "../types/patient.types";
import type { Gender as GenderType } from "../types/patient.types";

interface CompletePatientProfileFormProps {
    onCompleted: () => void;
    onLogout: () => void;
}

export default function CompletePatientProfileForm({
    onCompleted,
    onLogout,
}: CompletePatientProfileFormProps) {
    const [dateOfBirth, setDateOfBirth] = useState("");
    const [gender, setGender] = useState<string>("");
    const [emergencyContactName, setEmergencyContactName] =
        useState("");
    const [emergencyContactPhone, setEmergencyContactPhone] =
        useState("");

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
                dateOfBirth,
                gender: Number(gender) as GenderType,
                emergencyContactName: emergencyContactName.trim(),
                emergencyContactPhone: emergencyContactPhone.trim(),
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
                <div className="form-group">
                    <label>Date of birth</label>

                    <input
                        type="date"
                        value={dateOfBirth}
                        onChange={(e) =>
                            setDateOfBirth(e.target.value)
                        }
                        required
                    />
                </div>

                <div className="form-group">
                    <label>Gender</label>

                    <select
                        value={gender}
                        onChange={(e) => setGender(e.target.value)}
                        required
                    >
                        <option value="">Select gender</option>
                        <option value={Gender.Male}>Male</option>
                        <option value={Gender.Female}>Female</option>
                        <option value={Gender.Other}>Other</option>
                    </select>
                </div>

                <div className="form-group">
                    <label>Emergency contact name</label>

                    <input
                        value={emergencyContactName}
                        onChange={(e) =>
                            setEmergencyContactName(e.target.value)
                        }
                        placeholder="Full name"
                        required
                    />
                </div>

                <div className="form-group">
                    <label>Emergency contact phone</label>

                    <input
                        value={emergencyContactPhone}
                        onChange={(e) =>
                            setEmergencyContactPhone(e.target.value)
                        }
                        placeholder="Phone number"
                        required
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