import { useState, type FormEvent } from "react";
import { login } from "../services/authService";

interface LoginPageProps {
    onRegisterClick: () => void;
    onLoginSuccess: (role?: string) => Promise<void> | void;
}

export default function LoginPage({
    onRegisterClick,
    onLoginSuccess,
}: LoginPageProps) {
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

            const result = await login({
                email,
                password,
            });

            setMessage(result.message);
            setSuccess(result.success);

            if (result.success && result.token) {
                const normalizedRole = result.role?.trim() ?? "";

                localStorage.setItem("token", result.token);
                localStorage.setItem("role", normalizedRole);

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
                    <label>Email</label>

                    <input
                        type="email"
                        placeholder="you@example.com"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        required
                    />
                </div>

                <div className="form-group">
                    <label>Password</label>

                    <div className="password-input-wrapper">
                        <input
                            type={showPassword ? "text" : "password"}
                            placeholder="Enter your password"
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

            <div className="auth-footer">
                Don&apos;t have an account?{" "}

                <button
                    type="button"
                    className="link-button"
                    onClick={onRegisterClick}
                >
                    Register
                </button>
            </div>
        </div>
    );
}