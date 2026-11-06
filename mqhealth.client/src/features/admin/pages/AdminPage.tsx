import { useEffect, useState } from "react";
import { Navigate, Route, Routes, useLocation } from "react-router-dom";
import AdminTabs from "../components/AdminTabs";
import HospitalControlTab from "../../hospitals/components/HospitalControlTab";
import DeviceControlTab from "../../devices/components/DeviceControlTab";
import UserControlTab from "../components/UserControlTab";
import CareAssignmentTab from "../components/CareAssignmentTab";
import DashboardTab from "../../dashboard/components/DashboardTab";
import ProfileModal from "../../profile/components/ProfileModal";
import ThemeToggle from "../../../shared/components/ThemeToggle";
import {
    getMyProfile,
    getProfilePictureSrc,
} from "../../profile/services/profileService";
import type { Profile } from "../../profile/types/profile.types";

import adminStyles from "../styles/admin.module.css";
import { moduleClasses } from "../../../shared/utils/cx";

const cx = moduleClasses(adminStyles);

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
        <div className={cx("admin-shell")}>
            <header className={cx("admin-topbar")}>
                <div className={cx("admin-brand")}>
                    <div className={cx("admin-logo")}>MQ</div>

                    <div>
                        <h1>MQ Health</h1>
                        <p>Admin Panel</p>
                    </div>
                </div>

                <div className={cx("profile-menu-wrapper")}>
                    <button
                        type="button"
                        className={cx("profile-button")}
                        onClick={() => setProfileOpen((current) => !current)}
                    >
                        <div className={cx("profile-avatar")}>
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

                        <div className={cx("profile-text")}>
                            <span>
                                {profile
                                    ? `${profile.firstName} ${profile.lastName}`
                                    : "Admin"}
                            </span>

                            <small>{profile?.role ?? "Account"}</small>
                        </div>

                        <span className={cx("profile-arrow")}>
                            {profileOpen ? "▲" : "▼"}
                        </span>
                    </button>

                    {profileOpen && (
                        <div className={cx("profile-dropdown")}>
                            <button
                                type="button"
                                className={cx("profile-dropdown-item")}
                                onClick={openProfile}
                            >
                                Profile
                            </button>

                            <ThemeToggle className={cx("profile-dropdown-item")} />

                            <button
                                type="button"
                                className={cx("profile-dropdown-item danger")}
                                onClick={onLogout}
                            >
                                Logout
                            </button>
                        </div>
                    )}
                </div>
            </header>

            <main className={cx("admin-main")}>
                <div className={cx("admin-header")}>
                    <div>
                        <h2>Admin Dashboard</h2>

                        <p>
                            Manage users, hospitals, rooms, approvals, and system settings.
                        </p>
                    </div>
                </div>

                <section className={cx("admin-card")}>
                    <AdminTabs />

                    <div className={cx("admin-content")}>
                        {/* Relative to the parent /admin/* route in App. */}
                        <Routes>
                            <Route index element={<Navigate to="users" replace />} />

                            <Route path="users" element={<UserControlTab />} />

                            <Route path="hospitals/*" element={<HospitalControlTab />} />

                            <Route path="devices" element={<DeviceControlTab />} />

                            <Route path="care" element={<CareAssignmentTab />} />

                            <Route path="dashboard/*" element={<DashboardTab />} />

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
