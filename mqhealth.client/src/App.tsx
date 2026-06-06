import { useState } from "react";
import LoginPage from "./features/auth/pages/LoginPage";
import RegisterPage from "./features/auth/pages/RegisterPage";
import "./App.css";

function App() {
    const [page, setPage] = useState<"login" | "register" | "admin">("login");

    const handleLoginSuccess = (role?: string) => {
        if (role === "Admin") {
            setPage("admin");
        }
    };

    return (
        <div className="app-shell">
            <div className="brand-panel">
                <div className="brand-logo">MQ</div>
                <h1>MQ Health</h1>
                <p>
                    Secure healthcare access for doctors, patients, and administrators.
                </p>
            </div>

            <div className="content-panel">
                {page === "login" && (
                    <LoginPage
                        onRegisterClick={() => setPage("register")}
                        onLoginSuccess={handleLoginSuccess}
                    />
                )}

                {page === "register" && (
                    <RegisterPage
                        onLoginClick={() => setPage("login")}
                    />
                )}

                {page === "admin" && (
                    <div className="card">
                        <h2>You logged in as admin</h2>
                        <p className="muted">
                            Admin dashboard will be added later.
                        </p>

                        <button
                            className="secondary-button"
                            onClick={() => {
                                localStorage.clear();
                                setPage("login");
                            }}
                        >
                            Logout
                        </button>
                    </div>
                )}
            </div>
        </div>
    );
}

export default App;