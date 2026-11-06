import EyeIcon from "../../../shared/components/EyeIcon";
import { useState, type FormEvent } from "react";
import { login } from "../services/authService";
import { useAuthStore } from "../store/authStore";

interface LoginPageProps {
    onLoginSuccess: (role?: string) => Promise<void> | void;
}

export default function LoginPage({ onLoginSuccess }: LoginPageProps) {
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [showPassword, setShowPassword] = useState(false);

    const [message, setMessage] = useState("");
    const [success, setSuccess] = useState<boolean | null>(null);
    const [loading, setLoading] = useState(false);

    const submit = async (e: FormEvent) => {
        e.preventDefault();

        try {
            setLoading(true);
            setMessage("");
            setSuccess(null);

            const result = await login({ email: email.trim(), password });

            setMessage(result.message);
            setSuccess(result.success);

            if (result.success && result.token) {
                const normalizedRole = result.role?.trim() ?? "";

                useAuthStore.getState().setAuth(
                    result.token,
                    normalizedRole,
                    result.mustChangePassword
                );

                await onLoginSuccess(normalizedRole);
            }
        } catch {
            setMessage("Something went wrong while logging in.");
            setSuccess(false);
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="card">
            <h2>Welcome back</h2>

            <p className="muted">
                Login to access your MQ Health account.
            </p>

            <form className="form" onSubmit={submit}>
                <div className="form-group">
                    <label htmlFor="login-email">Email</label>

                    <input
                        id="login-email"
                        type="email"
                        placeholder="you@example.com"
                        autoComplete="username"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        required
                    />
                </div>

                <div className="form-group">
                    <label htmlFor="login-password">Password</label>

                    <div className="password-input-wrapper">
                        <input
                            id="login-password"
                            type={showPassword ? "text" : "password"}
                            placeholder="Enter your password"
                            autoComplete="current-password"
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
                            <EyeIcon crossed={showPassword} />
                        </button>
                    </div>
                </div>

                <button
                    className="primary-button"
                    type="submit"
                    disabled={loading}
                >
                    {loading ? "Logging in..." : "Login"}
                </button>
            </form>

            {message && (
                <div className={`alert ${success ? "success" : "error"}`}>
                    {message}
                </div>
            )}

            <p className="muted auth-hint">
                First time here? Use the temporary password your administrator
                gave you. You will be asked to choose your own.
            </p>
        </div>
    );
}
