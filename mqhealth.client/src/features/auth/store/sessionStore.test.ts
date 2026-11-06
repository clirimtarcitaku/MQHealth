import { beforeEach, describe, expect, it } from "vitest";
import { useAuthStore } from "./authStore";
import { homePath, useSessionStore } from "./sessionStore";

function signIn(role: string, mustChangePassword = false) {
    useAuthStore.getState().setAuth("token", role, mustChangePassword);
}

describe("homePath", () => {
    beforeEach(() => {
        useAuthStore.getState().logout();
    });

    it("sends anonymous users to login", () => {
        expect(homePath()).toBe("/login");
    });

    it("sends a temporary password to the change page before anything else", () => {
        signIn("Doctor", true);
        useSessionStore.setState({ needsProfile: true });

        expect(homePath()).toBe("/change-password");
    });

    it("sends doctors and patients with an incomplete profile to onboarding", () => {
        signIn("Patient");
        useSessionStore.setState({ needsProfile: true });

        expect(homePath()).toBe("/complete-profile");
    });

    it("sends each role to its own dashboard", () => {
        signIn("Admin");
        expect(homePath()).toBe("/admin");

        signIn("Doctor");
        useSessionStore.setState({ needsProfile: false });
        expect(homePath()).toBe("/doctor");
    });

    it("forgets the previous user's onboarding state on a new sign-in", () => {
        signIn("Patient");
        useSessionStore.setState({ needsProfile: false });

        useAuthStore.getState().logout();
        signIn("Doctor");

        expect(useSessionStore.getState().needsProfile).toBeNull();
    });
});
