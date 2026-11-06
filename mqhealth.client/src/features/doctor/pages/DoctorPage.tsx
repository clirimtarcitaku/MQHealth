import { useState } from "react";
import { getProfilePictureSrc } from "../../profile/services/profileService";
import { useMyProfile, useSetMyProfile } from "../../profile/services/profileQueries";
import { doctorVitalsKey } from "../services/doctorQueries";
import { useLiveInvalidation } from "../../../shared/realtime/useLiveInvalidation";
import DoctorDashboard from "../components/DoctorDashboard";
import ThemeToggle from "../../../shared/components/ThemeToggle";
import LiveIndicator from "../../../shared/components/LiveIndicator";
import ProfileModal from "../../profile/components/ProfileModal";
import doctorDashboardStyles from "../styles/doctor-dashboard.module.css";
import { moduleClasses } from "../../../shared/utils/cx";

const cx = moduleClasses(doctorDashboardStyles);

interface DoctorPageProps {
    onLogout: () => void;
}

export default function DoctorPage({ onLogout }: DoctorPageProps) {
    const profile = useMyProfile().data ?? null;
    const setProfile = useSetMyProfile();
    const [menuOpen, setMenuOpen] = useState(false);
    const [profileModalOpen, setProfileModalOpen] = useState(false);

    const picSrc = getProfilePictureSrc(profile);

    // The server only sends readings of patients this doctor is assigned to.
    useLiveInvalidation((reading) => [doctorVitalsKey(reading.patientProfileId, reading.hospitalId)]);

    return (
        <div className={cx("doctor-shell")}>
            {/* Top bar */}
            <header className={cx("doctor-topbar")}>
                <div className={cx("doctor-brand")}>
                    <div className={cx("doctor-logo")}>MQ</div>
                    <div className={cx("doctor-brand-text")}>
                        <h1>MQ Health</h1>
                        <p>Doctor Dashboard</p>
                    </div>
                </div>

                <div className={cx("doctor-topbar-right")}>
                    <LiveIndicator />
                    <div className={cx("doctor-profile-wrapper")}>
                        <button
                            type="button"
                            className={cx("doctor-profile-btn")}
                            onClick={() => setMenuOpen((o) => !o)}
                        >
                            <div className={cx("doctor-avatar")}>
                                {picSrc
                                    ? <img src={picSrc} alt="Profile" />
                                    : <span>{profile?.firstName?.[0] ?? "D"}</span>}
                            </div>
                            <div className={cx("doctor-profile-text")}>
                                <span>{profile ? `Dr. ${profile.firstName} ${profile.lastName}` : "Doctor"}</span>
                                <small>{profile?.role ?? "Doctor"}</small>
                            </div>
                            <span className={cx("doctor-profile-arrow")}>{menuOpen ? "▲" : "▼"}</span>
                        </button>

                        {menuOpen && (
                            <div className={cx("doctor-profile-dropdown")}>
                                <button
                                    type="button"
                                    className={cx("doctor-dropdown-item")}
                                    onClick={() => {
                                        setMenuOpen(false);
                                        setProfileModalOpen(true);
                                    }}
                                >
                                    Profile
                                </button>
                                <ThemeToggle className={cx("doctor-dropdown-item")} />
                                <button
                                    type="button"
                                    className={cx("doctor-dropdown-item danger")}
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
            <div className={cx("doctor-hero")}>
                <div className={cx("doctor-hero-text")}>
                    <h2>
                        {profile
                            ? `Welcome, Dr. ${profile.firstName} ${profile.lastName}`
                            : "Doctor Dashboard"}
                    </h2>
                    <p>Monitor your patients&apos; health &mdash; KPIs, readings, and latest state at a glance.</p>
                </div>
            </div>

            {/* Main content */}
            <main className={cx("doctor-main")}>
                <DoctorDashboard />
            </main>

            <ProfileModal
                open={profileModalOpen}
                role="doctor"
                onClose={() => setProfileModalOpen(false)}
                onProfileUpdated={setProfile}
            />
        </div>
    );
}
