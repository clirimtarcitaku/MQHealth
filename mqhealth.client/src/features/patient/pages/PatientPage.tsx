interface PatientPageProps {
    onLogout: () => void;
}

export default function PatientPage({ onLogout }: PatientPageProps) {
    return (
        <div className="app-shell">
            <div className="brand-panel">
                <div className="brand-logo">MQ</div>

                <h1>Patient dashboard</h1>

                <p>
                    Welcome to your MQ Health patient workspace.
                </p>
            </div>

            <div className="content-panel">
                <div className="card">
                    <h2>Patient dashboard</h2>

                    <p className="muted">
                        Your patient profile is completed. The real dashboard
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