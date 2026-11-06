import { create } from "zustand";
import { useAuthStore } from "./authStore";
import { refreshSession } from "../services/authService";
import { getOnboardingStatus } from "../../onboarding/services/onboardingService";

interface SessionState {
    /** False until the refresh cookie was checked on page load. */
    ready: boolean;
    /**
     * Doctors and patients must complete their profile before using the app;
     * null while unknown for the current sign-in.
     */
    needsProfile: boolean | null;
}

export const useSessionStore = create<SessionState>(() => ({
    ready: false,
    needsProfile: null,
}));

// A new sign-in (or sign-out) makes the previous user's onboarding state meaningless.
useAuthStore.subscribe((state, previous) => {
    if (state.token === null || previous.token === null || state.role !== previous.role) {
        useSessionStore.setState({ needsProfile: null });
    }
});

export function normalizeRole(role?: string | null) {
    return role?.trim().toLowerCase() ?? "";
}

/**
 * Loads whether the signed-in doctor or patient still has to complete their
 * profile. Returns false when the check failed.
 */
export async function loadOnboarding(): Promise<boolean> {
    const role = normalizeRole(useAuthStore.getState().role);

    if (role !== "doctor" && role !== "patient") {
        useSessionStore.setState({ needsProfile: false });
        return true;
    }

    const result = await getOnboardingStatus();

    if (!result.success) {
        return false;
    }

    useSessionStore.setState({ needsProfile: result.requiresProfileCompletion });
    return true;
}

let bootstrap: Promise<void> | null = null;

/** Restores the session from the HttpOnly refresh cookie, once per page load. */
export function bootstrapSession(): Promise<void> {
    bootstrap ??= (async () => {
        const result = await refreshSession();

        if (result.success && !useAuthStore.getState().mustChangePassword) {
            if (!(await loadOnboarding())) {
                useAuthStore.getState().logout();
            }
        }

        useSessionStore.setState({ ready: true });
    })();

    return bootstrap;
}

/** Where a user in the current session state belongs. */
export function homePath(): string {
    const { token, role, mustChangePassword } = useAuthStore.getState();
    const normalizedRole = normalizeRole(role);

    if (!token) {
        return "/login";
    }

    if (mustChangePassword) {
        return "/change-password";
    }

    if (normalizedRole === "admin") {
        return "/admin";
    }

    if (normalizedRole === "doctor" || normalizedRole === "patient") {
        return useSessionStore.getState().needsProfile
            ? "/complete-profile"
            : `/${normalizedRole}`;
    }

    return "/login";
}
