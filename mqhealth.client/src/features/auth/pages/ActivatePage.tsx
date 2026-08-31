import { useState, type FormEvent } from "react";
import { activateAccount } from "../services/authService";
import { useAuthStore } from "../store/authStore";

interface ActivatePageProps {
    email: string;
    onActivated: (role?: string) => Promise<void> | void;
    onBackToLogin: () => void;
}

export default function ActivatePage({
    email,
    onActivated,
    onBackToLogin,
}: ActivatePageProps) {
    const [password, setPassword] = useState("");
    const [confirmPassword, setConfirmPassword] = useState("");
    const [showPassword, setShowPassword] = useState(false);

    const [message, setMessage] = useState("");
    const [success, setSuccess] = useState<boolean | null>(null);
    const [loading, setLoading] = useState(false);

    const submit = async (e: FormEvent) => {
        e.preventDefault();

        if (password !== confirmPassword) {
            setMessage("Passwords do not match.");
            setSuccess(false);
            return;
        }

        try {
            setLoading(true);
            setMessage("");
            setSuccess(null);

            const result = await activateAccount({
                email,
                password,
                confirmPassword,
            });

            setMessage(result.message);
            setSuccess(result.success);

            if (result.success && result.token) {
                const normalizedRole = result.role?.trim() ?? "";

                useAuthStore.getState().setAuth(result.token, normalizedRole);

                await onActivated(normalizedRole);
            }
        } catch {
            setMessage("Something went wrong while activating your account.");
            setSuccess(false);
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="card">
            <h2>Set up your account</h2>

            <p className="muted">
                Your account was created by an administrator. Choose a
                password to activate it.
            </p>

            <form className="form" onSubmit={submit}>
                <div className="form-group">
                    <label>Email</label>

                    <input type="email" value={email} disabled />
                </div>

                <div className="form-group">
                    <label>New password</label>

                    <div className="password-input-wrapper">
                        <input
                            type={showPassword ? "text" : "password"}
                            placeholder="Choose a password"
                            value={password}
                            onChange={(e) => setPassword(e.target.value)}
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
                    <label>Confirm password</label>

                    <input
                        type={showPassword ? "text" : "password"}
                        placeholder="Re-enter your password"
                        value={confirmPassword}
                        onChange={(e) =>
                            setConfirmPassword(e.target.value)
                        }
                        required
                    />
                </div>

                <button
                    className="primary-button"
                    type="submit"
                    disabled={loading}
                >
                    {loading ? "Activating..." : "Activate account"}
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
                    onClick={onBackToLogin}
                >
                    Back to login
                </button>
            </div>
        </div>
    );
}
