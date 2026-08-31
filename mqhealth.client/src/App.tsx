import { useCallback, useEffect, useState } from "react";
import LoginPage from "./features/auth/pages/LoginPage";
import ActivatePage from "./features/auth/pages/ActivatePage";
import AdminPage from "./features/admin/pages/AdminPage";
import CompleteProfilePage from "./features/onboarding/pages/CompleteProfilePage";
import DoctorPage from "./features/doctor/pages/DoctorPage";
import PatientPage from "./features/patient/pages/PatientPage";
import { getOnboardingStatus } from "./features/onboarding/services/onboardingService";
import { useAuthStore } from "./features/auth/store/authStore";
import {
    logout as logoutRequest,
    refreshSession,
} from "./features/auth/services/authService";

import "./App.css";

type AppPage =
    | "checking"
    | "login"
    | "activate"
    | "admin"
    | "doctor"
    | "patient"
    | "complete-profile";

const AUTHENTICATED_PAGES: AppPage[] = [
    "admin",
    "doctor",
    "patient",
    "complete-profile",
];

function normalizeRole(role?: string | null) {
    return role?.trim().toLowerCase() ?? "";
}

function App() {
    const [page, setPage] = useState<AppPage>("checking");
    const [currentRole, setCurrentRole] = useState("");
    const [activationEmail, setActivationEmail] = useState("");

    const token = useAuthStore((state) => state.token);

    const handleLogout = useCallback(() => {
        void logoutRequest();
        useAuthStore.getState().logout();
        setCurrentRole("");
        setPage("login");
    }, []);

    const routeAuthenticatedUser = useCallback(
        async (role?: string | null) => {
            const normalizedRole = normalizeRole(role);

            setCurrentRole(normalizedRole);

            if (normalizedRole === "admin") {
                setPage("admin");
                return;
            }

            if (
                normalizedRole !== "doctor" &&
                normalizedRole !== "patient"
            ) {
                handleLogout();
                return;
            }

            const onboardingResult = await getOnboardingStatus();

            if (!onboardingResult.success) {
                handleLogout();
                return;
            }

            if (onboardingResult.requiresProfileCompletion) {
                setPage("complete-profile");
                return;
            }

            if (normalizedRole === "doctor") {
                setPage("doctor");
                return;
            }

            if (normalizedRole === "patient") {
                setPage("patient");
                return;
            }

            handleLogout();
        },
        [handleLogout]
    );

    useEffect(() => {
        let cancelled = false;

        (async () => {
            const result = await refreshSession();

            if (cancelled) {
                return;
            }

            if (!result.success || !result.token) {
                setPage("login");
                return;
            }

            await routeAuthenticatedUser(result.role);
        })();

        return () => {
            cancelled = true;
        };
    }, [routeAuthenticatedUser]);

    useEffect(() => {
        if (token === null && AUTHENTICATED_PAGES.includes(page)) {
            setCurrentRole("");
            setPage("login");
        }
    }, [token, page]);

    const handleLoginSuccess = async (role?: string) => {
        await routeAuthenticatedUser(role);
    };

    const handleNeedsActivation = (email: string) => {
        setActivationEmail(email);
        setPage("activate");
    };

    const handleProfileCompleted = () => {
        if (currentRole === "doctor") {
            setPage("doctor");
            return;
        }

        if (currentRole === "patient") {
            setPage("patient");
            return;
        }

        handleLogout();
    };

    if (page === "checking") {
        return (
            <div className="app-shell">
                <div className="brand-panel">
                    <div className="brand-logo">MQ</div>

                    <h1>MQ Health</h1>

                    <p>
                        Secure healthcare access for doctors, patients, and
                        administrators.
                    </p>
                </div>

                <div className="content-panel">
                    <div className="card">
                        <h2>Loading</h2>

                        <p className="muted">
                            Checking your account status...
                        </p>
                    </div>
                </div>
            </div>
        );
    }

    if (page === "admin") {
        return <AdminPage onLogout={handleLogout} />;
    }

    if (page === "doctor") {
        return <DoctorPage onLogout={handleLogout} />;
    }

    if (page === "patient") {
        return <PatientPage onLogout={handleLogout} />;
    }

    if (page === "complete-profile") {
        return (
            <CompleteProfilePage
                role={currentRole}
                onCompleted={handleProfileCompleted}
                onLogout={handleLogout}
            />
        );
    }

    return (
        <div className="app-shell">
            <div className="brand-panel">
                <div className="brand-logo">MQ</div>

                <h1>MQ Health</h1>

                <p>
                    Secure healthcare access for doctors, patients, and
                    administrators.
                </p>
            </div>

            <div className="content-panel">
                {page === "login" && (
                    <LoginPage
                        onLoginSuccess={handleLoginSuccess}
                        onNeedsActivation={handleNeedsActivation}
                    />
                )}

                {page === "activate" && (
                    <ActivatePage
                        email={activationEmail}
                        onActivated={handleLoginSuccess}
                        onBackToLogin={() => setPage("login")}
                    />
                )}
            </div>
        </div>
    );
}

export default App;