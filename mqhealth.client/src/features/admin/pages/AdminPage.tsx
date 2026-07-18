import { useEffect, useState } from "react";
import AdminTabs from "../components/AdminTabs";
import HospitalControlTab from "../../hospitals/components/HospitalControlTab";
import DeviceControlTab from "../../devices/components/DeviceControlTab";
import UserControlTab from "../components/UserControlTab";
import CareAssignmentTab from "../components/CareAssignmentTab";
import ProfileModal from "../../profile/components/ProfileModal";
import {
    getMyProfile,
    getProfilePictureSrc,
} from "../../profile/services/profileService";
import type { Profile } from "../../profile/types/profile.types";

import "../styles/admin.css";

type AdminMainTab = "users" | "hospitals" | "devices" | "care" | "dashboard" | "settings";

interface AdminPageProps {
    onLogout: () => void;
}

export default function AdminPage({ onLogout }: AdminPageProps) {
    const [activeTab, setActiveTab] = useState<AdminMainTab>("users");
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
                    <AdminTabs
                        activeTab={activeTab}
                        onTabChange={setActiveTab}
                    />

                    <div className="admin-content">
                        {activeTab === "users" && <UserControlTab />}

                        {activeTab === "hospitals" && <HospitalControlTab />}

                        {activeTab === "devices" && <DeviceControlTab />}

                        {activeTab === 'care' && <CareAssignmentTab />}

                        {activeTab === 'dashboard' && (
                            <div className="empty-state">
                                <h3>Dashboard</h3>

                                <p>
                                    Dashboard statistics will be added here later.
                                </p>
                            </div>
                        )}

                        {activeTab === "settings" && (
                            <div className="empty-state">
                                <h3>Settings</h3>

                                <p>
                                    Admin settings will be added here later.
                                </p>
                            </div>
                        )}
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