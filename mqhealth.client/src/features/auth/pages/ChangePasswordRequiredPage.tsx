import { useState, type FormEvent } from "react";
import { changePassword } from "../services/authService";
import { useAuthStore } from "../store/authStore";

interface ChangePasswordRequiredPageProps {
    onChanged: (role?: string) => Promise<void> | void;
    onLogout: () => void;
}

export default function ChangePasswordRequiredPage({
    onChanged,
    onLogout,
}: ChangePasswordRequiredPageProps) {
    const [currentPassword, setCurrentPassword] = useState("");
    const [newPassword, setNewPassword] = useState("");
    const [confirmPassword, setConfirmPassword] = useState("");
    const [showPasswords, setShowPasswords] = useState(false);

    const [message, setMessage] = useState("");
    const [loading, setLoading] = useState(false);

    const submit = async (e: FormEvent) => {
        e.preventDefault();

        if (newPassword !== confirmPassword) {
            setMessage("Passwords do not match.");
            return;
        }

        if (newPassword.length < 8) {
            setMessage("New password must be at least 8 characters long.");
            return;
        }

        if (newPassword === currentPassword) {
            setMessage("Choose a password different from the temporary one.");
            return;
        }

        try {
            setLoading(true);
            setMessage("");

            const result = await changePassword({
                currentPassword,
                newPassword,
                confirmPassword,
            });

            if (!result.success || !result.token) {
                setMessage(result.message);
                return;
            }

            const role = result.role?.trim() ?? "";

            useAuthStore.getState().setAuth(result.token, role, false);

            await onChanged(role);
        } finally {
            setLoading(false);
        }
    };

    const inputType = showPasswords ? "text" : "password";

    return (
        <div className="card">
            <h2>Choose your password</h2>

            <p className="muted">
                You signed in with a temporary password. Set your own password
                to continue.
            </p>

            <form className="form" onSubmit={submit}>
                <div className="form-group">
                    <label htmlFor="current-password">Temporary password</label>

                    <input
                        id="current-password"
                        type={inputType}
                        autoComplete="current-password"
                        value={currentPassword}
                        onChange={(e) => setCurrentPassword(e.target.value)}
                        required
                    />
                </div>

                <div className="form-group">
                    <label htmlFor="new-password">New password</label>

                    <input
                        id="new-password"
                        type={inputType}
                        autoComplete="new-password"
                        minLength={8}
                        value={newPassword}
                        onChange={(e) => setNewPassword(e.target.value)}
                        required
                    />
                </div>

                <div className="form-group">
                    <label htmlFor="confirm-password">Confirm new password</label>

                    <input
                        id="confirm-password"
                        type={inputType}
                        autoComplete="new-password"
                        minLength={8}
                        value={confirmPassword}
                        onChange={(e) => setConfirmPassword(e.target.value)}
                        required
                    />
                </div>

                <label className="inline-checkbox">
                    <input
                        type="checkbox"
                        checked={showPasswords}
                        onChange={(e) => setShowPasswords(e.target.checked)}
                    />
                    Show passwords
                </label>

                <button
                    className="primary-button"
                    type="submit"
                    disabled={loading}
                >
                    {loading ? "Saving..." : "Set password"}
                </button>
            </form>

            {message && <div className="alert error">{message}</div>}

            <div className="auth-footer">
                <button
                    type="button"
                    className="link-button"
                    onClick={onLogout}
                >
                    Log out
                </button>
            </div>
        </div>
    );
}
