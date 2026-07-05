interface DoctorPageProps {
    onLogout: () => void;
}

export default function DoctorPage({ onLogout }: DoctorPageProps) {
    return (
        <div className="app-shell">
            <div className="brand-panel">
                <div className="brand-logo">MQ</div>

                <h1>Doctor dashboard</h1>

                <p>
                    Welcome to your MQ Health doctor workspace.
                </p>
            </div>

            <div className="content-panel">
                <div className="card">
                    <h2>Doctor dashboard</h2>

                    <p className="muted">
                        Your doctor profile is completed. The real dashboard
                        modules can be added here next.
                    </p>

                    <button
                        type="button"
                        className="primary-button"
                        onClick={onLogout}
                    >
                        Logout
                    </button>
                </div>
            </div>
        </div>
    );
}