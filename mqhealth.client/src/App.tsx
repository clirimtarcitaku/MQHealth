import { useState } from "react";
import LoginPage from "./features/auth/pages/LoginPage";
import RegisterPage from "./features/auth/pages/RegisterPage";
import AdminPage from "./features/admin/pages/AdminPage";

import "./App.css";

function App() {
    const storedRole = localStorage.getItem("role");

    const [page, setPage] = useState<"login" | "register" | "admin">(
        storedRole?.toLowerCase() === "admin" ? "admin" : "login"
    );

    const handleLoginSuccess = (role?: string) => {
        if (role?.toLowerCase() === "admin") {
            setPage("admin");
            return;
        }

        setPage("login");
    };

    const handleLogout = () => {
        localStorage.clear();
        setPage("login");
    };

    if (page === "admin") {
        return <AdminPage onLogout={handleLogout} />;
    }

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
            </div>
        </div>
    );
}

export default App;