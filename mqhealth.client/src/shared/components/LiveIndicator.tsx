import { useLiveStatus, type LiveStatus } from "../realtime/vitalsConnection";
import "../styles/live-indicator.css";

const LABELS: Record<LiveStatus, string> = {
    live: "Live",
    connecting: "Connecting…",
    offline: "Not live",
};

const TITLES: Record<LiveStatus, string> = {
    live: "New readings appear automatically.",
    connecting: "Connecting to live updates…",
    offline: "Live updates are unavailable; the data refreshes when you reload or change filters.",
};

export default function LiveIndicator() {
    const status = useLiveStatus((state) => state.status);

    return (
        <span
            className={`live-indicator live-indicator-${status}`}
            title={TITLES[status]}
            role="status"
            aria-live="polite"
        >
            <span className="live-indicator-dot" aria-hidden="true" />
            {LABELS[status]}
        </span>
    );
}
