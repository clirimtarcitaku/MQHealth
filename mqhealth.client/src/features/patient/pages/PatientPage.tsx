import { useState } from "react";
import { Navigate, NavLink, Route, Routes, useNavigate } from "react-router-dom";
import MetricsTab from "../components/MetricsTab";
import DevicesTab from "../components/DevicesTab";
import { getProfilePictureSrc } from "../../profile/services/profileService";
import { useMyProfile, useSetMyProfile } from "../../profile/services/profileQueries";
import { patientVitalsKey } from "../services/patientQueries";
import { useLiveInvalidation } from "../../../shared/realtime/useLiveInvalidation";
import ThemeToggle from "../../../shared/components/ThemeToggle";
import LiveIndicator from "../../../shared/components/LiveIndicator";
import ProfileModal from "../../profile/components/ProfileModal";
import patientDashboardStyles from "../styles/patient-dashboard.module.css";
import { moduleClasses } from "../../../shared/utils/cx";

const cx = moduleClasses(patientDashboardStyles);

interface PatientPageProps {
    onLogout: () => void;
}

export default function PatientPage({ onLogout }: PatientPageProps) {
    const navigate = useNavigate();
    const profile = useMyProfile().data ?? null;
    const setProfile = useSetMyProfile();
    const [menuOpen, setMenuOpen] = useState(false);
    const [profileModalOpen, setProfileModalOpen] = useState(false);

    const profilePictureSrc = getProfilePictureSrc(profile);

    // Every view on this page shows the patient's own readings.
    useLiveInvalidation(() => [patientVitalsKey]);

    const handleShowDeviceMetrics = (deviceId: string) => {
        navigate(`/patient/devices/${deviceId}`);
    };

    const tabClass = ({ isActive }: { isActive: boolean }) =>
        cx(`patient-tab-btn${isActive ? " active" : ""}`);

    return (
        <div className={cx("patient-shell")}>
            {/* Top bar */}
            <header className={cx("patient-topbar")}>
                <div className={cx("patient-brand")}>
                    <div className={cx("patient-logo")}>MQ</div>
                    <div>
                        <h1>MQ Health</h1>
                        <p>Patient Dashboard</p>
                    </div>
                </div>

                <div className={cx("patient-topbar-right")}>
                    <LiveIndicator />
                    <div className={cx("patient-profile-wrapper")}>
                        <button
                            type="button"
                            className={cx("patient-profile-btn")}
                            onClick={() => setMenuOpen((o) => !o)}
                        >
                            <div className={cx("patient-avatar")}>
                                {profilePictureSrc ? (
                                    <img src={profilePictureSrc} alt="Profile" />
                                ) : (
                                    <span>{profile?.firstName?.[0] ?? "P"}</span>
                                )}
                            </div>
                            <div className={cx("patient-profile-text")}>
                                <span>
                                    {profile
                                        ? `${profile.firstName} ${profile.lastName}`
                                        : "Patient"}
                                </span>
                                <small>{profile?.role ?? "Patient"}</small>
                            </div>
                            <span className={cx("patient-profile-arrow")}>{menuOpen ? "▲" : "▼"}</span>
                        </button>

                        {menuOpen && (
                            <div className={cx("patient-profile-dropdown")}>
                                <button
                                    type="button"
                                    className={cx("patient-dropdown-item")}
                                    onClick={() => {
                                        setMenuOpen(false);
                                        setProfileModalOpen(true);
                                    }}
                                >
                                    Profile
                                </button>
                                <ThemeToggle className={cx("patient-dropdown-item")} />
                                <button
                                    type="button"
                                    className={cx("patient-dropdown-item danger")}
                                    onClick={onLogout}
                                >
                                    Logout
                                </button>
                            </div>
                        )}
                    </div>
                </div>
            </header>

            {/* Hero */}
            <div className={cx("patient-hero")}>
                <div className={cx("patient-hero-text")}>
                    <h2>
                        {profile
                            ? `Welcome back, ${profile.firstName}!`
                            : 'Patient Dashboard'}
                    </h2>
                    <p>Track your health metrics and monitor your connected devices.</p>
                </div>
            </div>

            {/* Main content */}
            <main className={cx("patient-main")}>
                <div className={cx("patient-card")}>
                    {/* Tab Navigation */}
                    <nav className={cx("patient-tabs scrollable-tabs")} aria-label="Dashboard">
                        <NavLink to="/patient/metrics" className={tabClass}>
                            My Metrics
                        </NavLink>
                        <NavLink to="/patient/devices" className={tabClass}>
                            My Devices
                        </NavLink>
                    </nav>

                    {/* Tab Content */}
                    <div className={cx("patient-tab-content")}>
                        <Routes>
                            <Route index element={<Navigate to="metrics" replace />} />
                            <Route
                                path="metrics"
                                element={<MetricsTab onShowDeviceMetrics={handleShowDeviceMetrics} />}
                            />
                            <Route path="devices/:deviceId?" element={<DevicesTab />} />
                            <Route path="*" element={<Navigate to="metrics" replace />} />
                        </Routes>
                    </div>
                </div>
            </main>

            <ProfileModal
                open={profileModalOpen}
                role="patient"
                onClose={() => setProfileModalOpen(false)}
                onProfileUpdated={setProfile}
            />
        </div>
    );
}