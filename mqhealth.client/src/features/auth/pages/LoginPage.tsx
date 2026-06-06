import { useState } from "react";
import { login } from "../services/authService";

interface LoginPageProps {
    onRegisterClick: () => void;
    onLoginSuccess: (role?: string) => void;
}

export default function LoginPage({
    onRegisterClick,
    onLoginSuccess,
}: LoginPageProps) {
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [message, setMessage] = useState("");
    const [success, setSuccess] = useState<boolean | null>(null);

    const submit = async (e: React.FormEvent) => {
        e.preventDefault();

        const result = await login({
            email,
            password,
        });

        setMessage(result.message);
        setSuccess(result.success);

        if (result.success && result.token) {
            localStorage.setItem("token", result.token);
            localStorage.setItem("role", result.role ?? "");

            onLoginSuccess(result.role);
        }
    };

    return (
        <div className="card">
            <h2>Welcome back</h2>
            <p className="muted">Login to access your MQ Health account.</p>

            <form className="form" onSubmit={submit}>
                <div className="form-group">
                    <label>Email</label>
                    <input
                        type="email"
                        placeholder="you@example.com"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                    />
                </div>

                <div className="form-group">
                    <label>Password</label>
                    <input
                        type="password"
                        placeholder="Enter your password"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                    />
                </div>

                <button className="primary-button" type="submit">
                    Login
                </button>
            </form>

            {message && (
                <div className={`alert ${success ? "success" : "error"}`}>
                    {message}
                </div>
            )}

            <div className="auth-footer">
                Don&apos;t have an account?{" "}
                <button className="link-button" onClick={onRegisterClick}>
                    Register
                </button>
            </div>
        </div>
    );
}