import { useEffect, useState } from "react";
import { getMyProfile, getProfilePictureSrc } from "../../profile/services/profileService";
import type { Profile } from "../../profile/types/profile.types";
import DoctorDashboard from "../components/DoctorDashboard";
import "../styles/doctor-dashboard.css";

interface DoctorPageProps {
    onLogout: () => void;
}

export default function DoctorPage({ onLogout }: DoctorPageProps) {
    const [profile, setProfile] = useState<Profile | null>(null);
    const [menuOpen, setMenuOpen] = useState(false);

    const picSrc = getProfilePictureSrc(profile);

    useEffect(() => {
        getMyProfile().then((res) => {
            if (res.success && res.profile) setProfile(res.profile);
        });
    }, []);

    return (
        <div className="doctor-shell">
            {/* Top bar */}
            <header className="doctor-topbar">
                <div className="doctor-brand">
                    <div className="doctor-logo">MQ</div>
                    <div className="doctor-brand-text">
                        <h1>MQ Health</h1>
                        <p>Doctor Dashboard</p>
                    </div>
                </div>

                <div className="doctor-topbar-right">
                    <div className="doctor-profile-wrapper">
                        <button
                            type="button"
                            className="doctor-profile-btn"
                            onClick={() => setMenuOpen((o) => !o)}
                        >
                            <div className="doctor-avatar">
                                {picSrc
                                    ? <img src={picSrc} alt="Profile" />
                                    : <span>{profile?.firstName?.[0] ?? "D"}</span>}
                            </div>
                            <div className="doctor-profile-text">
                                <span>{profile ? `Dr. ${profile.firstName} ${profile.lastName}` : "Doctor"}</span>
                                <small>{profile?.role ?? "Doctor"}</small>
                            </div>
                            <span className="doctor-profile-arrow">{menuOpen ? "▲" : "▼"}</span>
                        </button>

                        {menuOpen && (
                            <div className="doctor-profile-dropdown">
                                <button
                                    type="button"
                                    className="doctor-dropdown-item danger"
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
            <div className="doctor-hero">
                <div className="doctor-hero-text">
                    <h2>
                        {profile
                            ? `Welcome, Dr. ${profile.firstName} ${profile.lastName}`
                            : "Doctor Dashboard"}
                    </h2>
                    <p>Monitor your patients&apos; health in real time &mdash; KPIs, readings, and live state at a glance.</p>
                </div>
                <div className="doctor-hero-badge">
                    <span className="doctor-hero-badge-dot" />
                    Live monitoring active
                </div>
            </div>

            {/* Main content */}
            <main className="doctor-main">
                <DoctorDashboard />
            </main>
        </div>
    );
}
