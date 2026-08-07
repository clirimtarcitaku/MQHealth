import { useEffect, useState } from "react";
import { Navigate, Route, Routes, useLocation } from "react-router-dom";
import AdminTabs from "../components/AdminTabs";
import HospitalControlTab from "../../hospitals/components/HospitalControlTab";
import DeviceControlTab from "../../devices/components/DeviceControlTab";
import UserControlTab from "../components/UserControlTab";
import CareAssignmentTab from "../components/CareAssignmentTab";
import DashboardTab from "../../dashboard/components/DashboardTab";
import ProfileModal from "../../profile/components/ProfileModal";
import {
    getMyProfile,
    getProfilePictureSrc,
} from "../../profile/services/profileService";
import type { Profile } from "../../profile/types/profile.types";

import "../styles/admin.css";

interface AdminPageProps {
    onLogout: () => void;
}

export default function AdminPage({ onLogout }: AdminPageProps) {
    const location = useLocation();

    const [profileOpen, setProfileOpen] = useState(false);
    const [profileModalOpen, setProfileModalOpen] = useState(false);
    const [profile, setProfile] = useState<Profile | null>(null);

    const profilePictureSrc = getProfilePictureSrc(profile);

    function openProfile() {
        setProfileOpen(false);
        setProfileModalOpen(true);
    }

    async function loadHeaderProfile() {
        const result = await getMyProfile();

        if (result.success && result.profile) {
            setProfile(result.profile);
        }
    }

    useEffect(() => {
        loadHeaderProfile();
    }, []);

    // Close the profile dropdown whenever the admin navigates to a new route.
    useEffect(() => {
        setProfileOpen(false);
    }, [location.pathname]);

    return (
        <div className="admin-shell">
            <header className="admin-topbar">
                <div className="admin-brand">
                    <div className="admin-logo">MQ</div>

                    <div>
                        <h1>MQ Health</h1>
                        <p>Admin Panel</p>
                    </div>
                </div>

                <div className="profile-menu-wrapper">
                    <button
                        type="button"
                        className="profile-button"
                        onClick={() => setProfileOpen((current) => !current)}
                    >
                        <div className="profile-avatar">
                            {profilePictureSrc ? (
                                <img
                                    src={profilePictureSrc}
                                    alt="Profile"
                                />
                            ) : (
                                <span>
                                    {profile?.firstName?.[0] ?? "A"}
                                </span>
                            )}
                        </div>

                        <div className="profile-text">
                            <span>
                                {profile
                                    ? `${profile.firstName} ${profile.lastName}`
                                    : "Admin"}
                            </span>

                            <small>{profile?.role ?? "Account"}</small>
                        </div>

                        <span className="profile-arrow">
                            {profileOpen ? "▲" : "▼"}
                        </span>
                    </button>

                    {profileOpen && (
                        <div className="profile-dropdown">
                            <button
                                type="button"
                                className="profile-dropdown-item"
                                onClick={openProfile}
                            >
                                Profile
                            </button>

                            <button
                                type="button"
                                className="profile-dropdown-item danger"
                                onClick={onLogout}
                            >
                                Logout
                            </button>
                        </div>
                    )}
                </div>
            </header>

            <main className="admin-main">
                <div className="admin-header">
                    <div>
                        <h2>Admin Dashboard</h2>

                        <p>
                            Manage users, hospitals, rooms, approvals, and system settings.
                        </p>
                    </div>
                </div>

                <section className="admin-card">
                    <AdminTabs />

                    <div className="admin-content">
                        <Routes>
                            <Route path="/admin/users" element={<UserControlTab />} />

                            <Route
                                path="/admin/hospitals/*"
                                element={<HospitalControlTab />}
                            />

                            <Route path="/admin/devices" element={<DeviceControlTab />} />

                            <Route path="/admin/care" element={<CareAssignmentTab />} />

                            <Route
                                path="/admin/dashboard/*"
                                element={<DashboardTab />}
                            />

                            <Route
                                path="/admin/settings"
                                element={
                                    <div className="empty-state">
                                        <h3>Settings</h3>

                                        <p>
                                            Admin settings will be added here later.
                                        </p>
                                    </div>
                                }
                            />

                            <Route
                                path="*"
                                element={<Navigate to="/admin/users" replace />}
                            />
                        </Routes>
                    </div>
                </section>
            </main>

            <ProfileModal
                open={profileModalOpen}
                onClose={() => setProfileModalOpen(false)}
                onProfileUpdated={(updatedProfile) =>
                    setProfile(updatedProfile)
                }
            />
        </div>
    );
}
