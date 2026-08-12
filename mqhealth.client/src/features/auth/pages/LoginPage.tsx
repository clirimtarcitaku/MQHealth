import { useState, type FormEvent } from "react";
import { checkEmail, login } from "../services/authService";
import { useAuthStore } from "../store/authStore";

interface LoginPageProps {
    onLoginSuccess: (role?: string) => Promise<void> | void;
    onNeedsActivation: (email: string) => void;
}

type LoginStage = "email" | "password";

export default function LoginPage({
    onLoginSuccess,
    onNeedsActivation,
}: LoginPageProps) {
    const [stage, setStage] = useState<LoginStage>("email");

    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [showPassword, setShowPassword] = useState(false);

    const [message, setMessage] = useState("");
    const [success, setSuccess] = useState<boolean | null>(null);
    const [loading, setLoading] = useState(false);

    const submitEmail = async (e: FormEvent) => {
        e.preventDefault();

        try {
            setLoading(true);
            setMessage("");
            setSuccess(null);

            const result = await checkEmail({ email });

            if (!result.success) {
                setMessage(result.message);
                setSuccess(false);
                return;
            }

            if (result.requiresPassword) {
                setStage("password");
                return;
            }

            onNeedsActivation(email);
        } catch {
            setMessage("Something went wrong while checking your email.");
            setSuccess(false);
        } finally {
            setLoading(false);
        }
    };

    const submitPassword = async (e: FormEvent) => {
        e.preventDefault();

        try {
            setLoading(true);
            setMessage("");
            setSuccess(null);

            const result = await login({ email, password });

            setMessage(result.message);
            setSuccess(result.success);

            if (result.success && result.token) {
                const normalizedRole = result.role?.trim() ?? "";

                useAuthStore.getState().setAuth(result.token, normalizedRole);

                await onLoginSuccess(normalizedRole);
            }
        } catch {
            setMessage("Something went wrong while logging in.");
            setSuccess(false);
        } finally {
            setLoading(false);
        }
    };

    const backToEmail = () => {
        setStage("email");
        setPassword("");
        setMessage("");
        setSuccess(null);
    };

    return (
        <div className="card">
            <h2>Welcome back</h2>

            <p className="muted">
                Login to access your MQ Health account.
            </p>

            {stage === "email" && (
                <form className="form" onSubmit={submitEmail}>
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

                    <button
                        className="primary-button"
                        type="submit"
                        disabled={loading}
                    >
                        {loading ? "Checking..." : "Continue"}
                    </button>
                </form>
            )}

            {stage === "password" && (
                <form className="form" onSubmit={submitPassword}>
                    <div className="form-group">
                        <label>Email</label>

                        <input type="email" value={email} disabled />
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
            )}

            {message && (
                <div className={`alert ${success ? "success" : "error"}`}>
                    {message}
                </div>
            )}

            {stage === "password" && (
                <div className="auth-footer">
                    <button
                        type="button"
                        className="link-button"
                        onClick={backToEmail}
                    >
                        Use a different email
                    </button>
                </div>
            )}
        </div>
    );
}
