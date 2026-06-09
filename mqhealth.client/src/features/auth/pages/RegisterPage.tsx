import { useState } from "react";
import { register } from "../services/authService";
import { UserRole } from "../../../types/UserRole";
import type { RegisterRequest } from "../types/RegisterRequest";

interface RegisterPageProps {
    onLoginClick: () => void;
}

type RegisterForm = {
    firstName: string;
    lastName: string;
    email: string;
    password: string;
    homeAddress: string;
    role: RegisterRequest["role"];
};

export default function RegisterPage({
    onLoginClick,
}: RegisterPageProps) {
    const [form, setForm] = useState<RegisterForm>({
        firstName: "",
        lastName: "",
        email: "",
        password: "",
        homeAddress: "",
        role: UserRole.Patient,
    });

    const [showPassword, setShowPassword] = useState(false);

    const [message, setMessage] = useState("");
    const [success, setSuccess] = useState<boolean | null>(null);
    const [loading, setLoading] = useState(false);

    const updateField = (
        field:
            | "firstName"
            | "lastName"
            | "email"
            | "password"
            | "homeAddress",
        value: string
    ) => {
        setForm((currentForm) => ({
            ...currentForm,
            [field]: value,
        }));
    };

    const updateRole = (value: string) => {
        setForm((currentForm) => ({
            ...currentForm,
            role: Number(value) as RegisterRequest["role"],
        }));
    };

    const submit = async (e: React.FormEvent) => {
        e.preventDefault();

        try {
            setLoading(true);
            setMessage("");
            setSuccess(null);

            const request: RegisterRequest = {
                firstName: form.firstName.trim(),
                lastName: form.lastName.trim(),
                email: form.email.trim(),
                password: form.password,
                homeAddress: form.homeAddress.trim() || undefined,
                role: form.role,
            };

            const result = await register(request);

            setMessage(result.message);
            setSuccess(result.success);
        } catch {
            setMessage("Something went wrong while registering.");
            setSuccess(false);
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="card">
            <h2>Create account</h2>

            <p className="muted">
                Submit your registration request for admin approval.
            </p>

            <form className="form" onSubmit={submit}>
                <div className="form-group">
                    <label>First name</label>

                    <input
                        value={form.firstName}
                        onChange={(e) =>
                            updateField("firstName", e.target.value)
                        }
                        required
                    />
                </div>

                <div className="form-group">
                    <label>Last name</label>

                    <input
                        value={form.lastName}
                        onChange={(e) =>
                            updateField("lastName", e.target.value)
                        }
                        required
                    />
                </div>

                <div className="form-group">
                    <label>Email</label>

                    <input
                        type="email"
                        value={form.email}
                        onChange={(e) =>
                            updateField("email", e.target.value)
                        }
                        required
                    />
                </div>

                <div className="form-group">
                    <label>Password</label>

                    <div className="password-input-wrapper">
                        <input
                            type={showPassword ? "text" : "password"}
                            value={form.password}
                            onChange={(e) =>
                                updateField("password", e.target.value)
                            }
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
                    <label>Address</label>

                    <input
                        value={form.homeAddress}
                        onChange={(e) =>
                            updateField("homeAddress", e.target.value)
                        }
                        placeholder="Enter your address"
                    />
                </div>

                <div className="form-group">
                    <label>Role</label>

                    <select
                        value={form.role}
                        onChange={(e) => updateRole(e.target.value)}
                        required
                    >
                        <option value={UserRole.Doctor}>Doctor</option>
                        <option value={UserRole.Patient}>Patient</option>
                    </select>
                </div>

                <button
                    className="primary-button"
                    type="submit"
                    disabled={loading}
                >
                    {loading ? "Registering..." : "Register"}
                </button>
            </form>

            {message && (
                <div className={`alert ${success ? "success" : "error"}`}>
                    {message}
                </div>
            )}

            <div className="auth-footer">
                Already have an account?{" "}

                <button
                    type="button"
                    className="link-button"
                    onClick={onLoginClick}
                >
                    Login
                </button>
            </div>
        </div>
    );
}