import { lazy, Suspense, useCallback, useEffect, useState, type ReactNode } from "react";
import { Navigate, Route, Routes, useLocation, useNavigate } from "react-router-dom";
import LoginPage from "./features/auth/pages/LoginPage";
import ChangePasswordRequiredPage from "./features/auth/pages/ChangePasswordRequiredPage";
import { useAuthStore } from "./features/auth/store/authStore";
import {
    bootstrapSession,
    homePath,
    loadOnboarding,
    normalizeRole,
    useSessionStore,
} from "./features/auth/store/sessionStore";
import { logout as logoutRequest } from "./features/auth/services/authService";
import { queryClient } from "./api/queryClient";
import ConfirmDialogHost from "./shared/components/ConfirmDialog";

import "./App.css";

// Each role only downloads its own page (and its styles).
const AdminPage = lazy(() => import("./features/admin/pages/AdminPage"));
const DoctorPage = lazy(() => import("./features/doctor/pages/DoctorPage"));
const PatientPage = lazy(() => import("./features/patient/pages/PatientPage"));
const CompleteProfilePage = lazy(
    () => import("./features/onboarding/pages/CompleteProfilePage")
);

function AuthShell({ children }: { children: ReactNode }) {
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

            <div className="content-panel">{children}</div>
        </div>
    );
}

function LoadingCard({ text }: { text: string }) {
    return (
        <AuthShell>
            <div className="card" role="status">
                <h2>Loading</h2>

                <p className="muted">{text}</p>
            </div>
        </AuthShell>
    );
}

interface RequireAuthProps {
    children: ReactNode;
    /** Lower-case role names allowed here; any signed-in user when omitted. */
    roles?: string[];
    /** The page where a temporary password is replaced. */
    passwordChangePage?: boolean;
    /** The page where doctors and patients complete their profile. */
    onboardingPage?: boolean;
}

/**
 * Sends the user where they belong when they may not see this page: to
 * login, to the forced password change, to onboarding or to their own
 * dashboard. Re-evaluated whenever the session changes (e.g. on logout or a
 * failed token refresh).
 */
function RequireAuth({ children, roles, passwordChangePage, onboardingPage }: RequireAuthProps) {
    const location = useLocation();
    const token = useAuthStore((state) => state.token);
    const role = normalizeRole(useAuthStore((state) => state.role));
    const mustChangePassword = useAuthStore((state) => state.mustChangePassword);
    const needsProfile = useSessionStore((state) => state.needsProfile);

    if (!token) {
        return <Navigate to="/login" replace state={{ from: location.pathname }} />;
    }

    // Doctors and patients: wait until we know whether onboarding is pending.
    if (!mustChangePassword && role !== "admin" && needsProfile === null) {
        return <LoadingCard text="Checking your account status..." />;
    }

    const onRightPage =
        mustChangePassword === Boolean(passwordChangePage) &&
        (mustChangePassword ||
            (roles === undefined || roles.includes(role)) &&
            (role === "admin" || needsProfile === Boolean(onboardingPage)));

    return onRightPage ? <>{children}</> : <Navigate to={homePath()} replace />;
}

/** The login page; someone already signed in when arriving here goes home. */
function GuestOnly({ children }: { children: ReactNode }) {
    // Captured once: signing in on this page is handled by continueSignedIn.
    const [signedInOnArrival] = useState(() => useAuthStore.getState().token !== null);

    return signedInOnArrival ? <Navigate to={homePath()} replace /> : <>{children}</>;
}

function useLogout() {
    const navigate = useNavigate();

    return useCallback(() => {
        void logoutRequest();
        useAuthStore.getState().logout();
        // No cached data of this user may survive into the next session.
        queryClient.clear();
        navigate("/login", { replace: true });
    }, [navigate]);
}

function App() {
    const ready = useSessionStore((state) => state.ready);
    const role = useAuthStore((state) => state.role);
    const location = useLocation();
    const navigate = useNavigate();
    const handleLogout = useLogout();

    useEffect(() => {
        void bootstrapSession();
    }, []);

    /** After login or password change: back to the requested page, or home. */
    const continueSignedIn = useCallback(async () => {
        if (!(await loadOnboarding())) {
            handleLogout();
            return;
        }

        const from = (location.state as { from?: string } | null)?.from;
        const home = homePath();

        // Only return to a page inside the user's own area.
        navigate(from && from.startsWith(home) ? from : home, { replace: true });
    }, [handleLogout, location.state, navigate]);

    if (!ready) {
        return <LoadingCard text="Checking your account status..." />;
    }

    const dashboardFallback = <LoadingCard text="Loading your dashboard..." />;

    return (
        <Suspense fallback={dashboardFallback}>
            <Routes>
                <Route
                    path="/login"
                    element={
                        <GuestOnly>
                            <AuthShell>
                                <LoginPage onLoginSuccess={continueSignedIn} />
                            </AuthShell>
                        </GuestOnly>
                    }
                />

                <Route
                    path="/change-password"
                    element={
                        <RequireAuth passwordChangePage>
                            <AuthShell>
                                <ChangePasswordRequiredPage
                                    onChanged={continueSignedIn}
                                    onLogout={handleLogout}
                                />
                            </AuthShell>
                        </RequireAuth>
                    }
                />

                <Route
                    path="/complete-profile"
                    element={
                        <RequireAuth roles={["doctor", "patient"]} onboardingPage>
                            <CompleteProfilePage
                                role={normalizeRole(role)}
                                onCompleted={() => {
                                    useSessionStore.setState({ needsProfile: false });
                                    navigate(homePath(), { replace: true });
                                }}
                                onLogout={handleLogout}
                            />
                        </RequireAuth>
                    }
                />

                <Route
                    path="/admin/*"
                    element={
                        <RequireAuth roles={["admin"]}>
                            <AdminPage onLogout={handleLogout} />
                        </RequireAuth>
                    }
                />

                <Route
                    path="/doctor/*"
                    element={
                        <RequireAuth roles={["doctor"]}>
                            <DoctorPage onLogout={handleLogout} />
                        </RequireAuth>
                    }
                />

                <Route
                    path="/patient/*"
                    element={
                        <RequireAuth roles={["patient"]}>
                            <PatientPage onLogout={handleLogout} />
                        </RequireAuth>
                    }
                />

                <Route path="*" element={<Navigate to={homePath()} replace />} />
            </Routes>

            <ConfirmDialogHost />
        </Suspense>
    );
}

export default App;
