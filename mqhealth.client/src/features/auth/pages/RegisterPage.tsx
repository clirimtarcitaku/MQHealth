import { useState } from "react";
import { register } from "../services/authService";
import { UserRole } from "../../../types/UserRole";

interface RegisterPageProps {
    onLoginClick: () => void;
}

export default function RegisterPage({
    onLoginClick,
}: RegisterPageProps) {
    const [form, setForm] = useState({
        firstName: "",
        lastName: "",
        email: "",
        password: "",
        role: UserRole.Patient,
    });

    const [message, setMessage] = useState("");
    const [success, setSuccess] = useState<boolean | null>(null);

    const submit = async (e: React.FormEvent) => {
        e.preventDefault();

        const result = await register(form);

        setMessage(result.message);
        setSuccess(result.success);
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
                            setForm({
                                ...form,
                                firstName: e.target.value,
                            })
                        }
                    />
                </div>

                <div className="form-group">
                    <label>Last name</label>
                    <input
                        value={form.lastName}
                        onChange={(e) =>
                            setForm({
                                ...form,
                                lastName: e.target.value,
                            })
                        }
                    />
                </div>

                <div className="form-group">
                    <label>Email</label>
                    <input
                        type="email"
                        value={form.email}
                        onChange={(e) =>
                            setForm({
                                ...form,
                                email: e.target.value,
                            })
                        }
                    />
                </div>

                <div className="form-group">
                    <label>Password</label>
                    <input
                        type="password"
                        value={form.password}
                        onChange={(e) =>
                            setForm({
                                ...form,
                                password: e.target.value,
                            })
                        }
                    />
                </div>

                <div className="form-group">
                    <label>Role</label>
                    <select
                        value={form.role}
                        onChange={(e) =>
                            setForm({
                                ...form,
                                role: Number(e.target.value) as UserRole,
                            })
                        }
                    >
                        <option value={UserRole.Admin}>Admin</option>
                        <option value={UserRole.Doctor}>Doctor</option>
                        <option value={UserRole.Patient}>Patient</option>
                    </select>
                </div>

                <button className="primary-button" type="submit">
                    Register
                </button>
            </form>

            {message && (
                <div className={`alert ${success ? "success" : "error"}`}>
                    {message}
                </div>
            )}

            <div className="auth-footer">
                Already have an account?{" "}
                <button className="link-button" onClick={onLoginClick}>
                    Login
                </button>
            </div>
        </div>
    );
}