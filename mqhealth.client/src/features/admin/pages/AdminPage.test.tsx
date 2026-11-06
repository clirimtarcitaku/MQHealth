import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import AdminPage from "./AdminPage";

vi.mock("../components/UserControlTab", () => ({ default: () => <p>users-tab</p> }));
vi.mock("../../hospitals/components/HospitalControlTab", () => ({ default: () => <p>hospitals-tab</p> }));
vi.mock("../../devices/components/DeviceControlTab", () => ({ default: () => <p>devices-tab</p> }));
vi.mock("../components/CareAssignmentTab", () => ({ default: () => <p>care-tab</p> }));
vi.mock("../../dashboard/components/DashboardTab", () => ({ default: () => <p>dashboard-tab</p> }));
vi.mock("../../profile/components/ProfileModal", () => ({ default: () => null }));
vi.mock("../../../shared/components/ThemeToggle", () => ({ default: () => null }));
vi.mock("../../profile/services/profileService", () => ({
    getMyProfile: () => Promise.resolve({ success: false }),
    getProfilePictureSrc: () => null,
}));

/** Mounted the way App.tsx mounts it: as a descendant of /admin/*. */
function renderAt(path: string) {
    return render(
        <MemoryRouter initialEntries={[path]}>
            <Routes>
                <Route path="/admin/*" element={<AdminPage onLogout={() => {}} />} />
            </Routes>
        </MemoryRouter>
    );
}

describe("AdminPage routing", () => {
    afterEach(cleanup);

    it("shows the tab in the URL and switches tabs", async () => {
        renderAt("/admin/devices");
        expect(await screen.findByText("devices-tab")).toBeTruthy();

        fireEvent.click(screen.getByText("Hospitals"));
        expect(await screen.findByText("hospitals-tab")).toBeTruthy();

        fireEvent.click(screen.getByText("Dashboard"));
        expect(await screen.findByText("dashboard-tab")).toBeTruthy();
    });

    it("keeps nested paths inside their tab", async () => {
        renderAt("/admin/hospitals/abc/rooms");
        expect(await screen.findByText("hospitals-tab")).toBeTruthy();
    });

    it("sends /admin and unknown paths to user control", async () => {
        renderAt("/admin");
        expect(await screen.findByText("users-tab")).toBeTruthy();
        cleanup();

        renderAt("/admin/nope");
        expect(await screen.findByText("users-tab")).toBeTruthy();
    });
});
