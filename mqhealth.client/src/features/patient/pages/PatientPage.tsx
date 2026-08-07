import { useEffect, useState } from "react";
import MetricsTab from "../components/MetricsTab";
import DevicesTab from "../components/DevicesTab";
import { getMyProfile, getProfilePictureSrc } from "../../profile/services/profileService";
import type { Profile } from "../../profile/types/profile.types";
import "../styles/patient-dashboard.css";

type PatientMainTab = "metrics" | "devices";

interface PatientPageProps {
    onLogout: () => void;
}

export default function PatientPage({ onLogout }: PatientPageProps) {
    const [activeTab, setActiveTab] = useState<PatientMainTab>("metrics");
    const [profile, setProfile] = useState<Profile | null>(null);
    const [menuOpen, setMenuOpen] = useState(false);

    const profilePictureSrc = getProfilePictureSrc(profile);

    useEffect(() => {
        getMyProfile().then((result) => {
            if (result.success && result.profile) setProfile(result.profile);
        });
    }, []);

    const handleShowDeviceMetrics = (_deviceId: string, _deviceName: string) => {
        setActiveTab("devices");
    };

    return (
        <div className="patient-shell">
            {/* Top bar */}
            <header className="patient-topbar">
                <div className="patient-brand">
                    <div className="patient-logo">MQ</div>
                    <div>
                        <h1>MQ Health</h1>
                        <p>Patient Dashboard</p>
                    </div>
                </div>

                <div className="patient-topbar-right">
                    <div className="patient-profile-wrapper">
                        <button
                            type="button"
                            className="patient-profile-btn"
                            onClick={() => setMenuOpen((o) => !o)}
                        >
                            <div className="patient-avatar">
                                {profilePictureSrc ? (
                                    <img src={profilePictureSrc} alt="Profile" />
                                ) : (
                                    <span>{profile?.firstName?.[0] ?? "P"}</span>
                                )}
                            </div>
                            <div className="patient-profile-text">
                                <span>
                                    {profile
                                        ? `${profile.firstName} ${profile.lastName}`
                                        : "Patient"}
                                </span>
                                <small>{profile?.role ?? "Patient"}</small>
                            </div>
                            <span className="patient-profile-arrow">{menuOpen ? "▲" : "▼"}</span>
                        </button>

                        {menuOpen && (
                            <div className="patient-profile-dropdown">
                                <button
                                    type="button"
                                    className="patient-dropdown-item danger"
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
            <div className="patient-hero">
                <div className="patient-hero-text">
                    <h2>
                        {profile
                            ? `Welcome back, ${profile.firstName}!`
                            : 'Patient Dashboard'}
                    </h2>
                    <p>Track your health metrics and monitor your connected devices.</p>
                </div>
                <div className="patient-hero-badge">
                    <span className="patient-hero-badge-dot" />
                    Live Monitoring
                </div>
            </div>

            {/* Main content */}
            <main className="patient-main">
                <div className="patient-card">
                    {/* Tab Navigation */}
                    <div className="patient-tabs scrollable-tabs">
                        <button
                            className={`patient-tab-btn${activeTab === "metrics" ? " active" : ""}`}
                            onClick={() => setActiveTab("metrics")}
                        >
                            My Metrics
                        </button>
                        <button
                            className={`patient-tab-btn${activeTab === "devices" ? " active" : ""}`}
                            onClick={() => setActiveTab("devices")}
                        >
                            My Devices
                        </button>
                    </div>

                    {/* Tab Content */}
                    <div className="patient-tab-content">
                        {activeTab === "metrics" && (
                            <MetricsTab onShowDeviceMetrics={handleShowDeviceMetrics} />
                        )}
                        {activeTab === "devices" && <DevicesTab />}
                    </div>
                </div>
            </main>
        </div>
    );
}