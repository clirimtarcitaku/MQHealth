import CompleteDoctorProfileForm from "../../doctor/components/CompleteDoctorProfileForm";
import CompletePatientProfileForm from "../../patient/components/CompletePatientProfileForm";

interface CompleteProfilePageProps {
    role: string;
    onCompleted: () => void;
    onLogout: () => void;
}

export default function CompleteProfilePage({
    role,
    onCompleted,
    onLogout,
}: CompleteProfilePageProps) {
    const normalizedRole = role.trim().toLowerCase();

    return (
        <div className="app-shell">
            <div className="brand-panel">
                <div className="brand-logo">MQ</div>

                <h1>Complete your profile</h1>

                <p>
                    Before entering the system, please complete your required
                    MQ Health profile information.
                </p>
            </div>

            <div className="content-panel">
                {normalizedRole === "doctor" && (
                    <CompleteDoctorProfileForm
                        onCompleted={onCompleted}
                        onLogout={onLogout}
                    />
                )}

                {normalizedRole === "patient" && (
                    <CompletePatientProfileForm
                        onCompleted={onCompleted}
                        onLogout={onLogout}
                    />
                )}

                {normalizedRole !== "doctor" &&
                    normalizedRole !== "patient" && (
                        <div className="card">
                            <h2>Invalid role</h2>

                            <p className="muted">
                                Your account role is not valid for profile
                                completion.
                            </p>

                            <button
                                type="button"
                                className="primary-button"
                                onClick={onLogout}
                            >
                                Logout
                            </button>
                        </div>
                    )}
            </div>
        </div>
    );
}