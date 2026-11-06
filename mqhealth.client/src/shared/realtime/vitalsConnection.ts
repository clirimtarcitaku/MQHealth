import {
    HubConnection,
    HubConnectionBuilder,
    HubConnectionState,
    LogLevel,
} from "@microsoft/signalr";
import { create } from "zustand";
import { useAuthStore } from "../../features/auth/store/authStore";

/** A reading pushed by the server right after it was stored. */
export interface VitalsReading {
    hospitalId: string;
    patientProfileId: string;
    medicalDeviceId: string;
    measuredAtUtc: string;
    heartRateBpm?: number | null;
    bodyTemperatureCelsius?: number | null;
}

export type LiveStatus = "offline" | "connecting" | "live";

export const useLiveStatus = create<{ status: LiveStatus }>(() => ({
    status: "offline",
}));

type Listener = (reading: VitalsReading) => void;

const listeners = new Set<Listener>();
let connection: HubConnection | null = null;

function setStatus(status: LiveStatus) {
    useLiveStatus.setState({ status });
}

function buildConnection(): HubConnection {
    const hub = new HubConnectionBuilder()
        .withUrl("/hubs/vitals", {
            // Read on every (re)connect, so a refreshed token is picked up.
            accessTokenFactory: () => useAuthStore.getState().token ?? "",
        })
        .withAutomaticReconnect()
        .configureLogging(LogLevel.Warning)
        .build();

    hub.on("vitals", (reading: VitalsReading) => {
        listeners.forEach((listener) => listener(reading));
    });

    hub.onreconnecting(() => setStatus("connecting"));
    hub.onreconnected(() => setStatus("live"));
    hub.onclose(() => setStatus("offline"));

    return hub;
}

async function ensureStarted() {
    if (!useAuthStore.getState().token || listeners.size === 0) {
        return;
    }

    connection ??= buildConnection();

    if (connection.state !== HubConnectionState.Disconnected) {
        return;
    }

    setStatus("connecting");

    try {
        await connection.start();
        setStatus("live");
    } catch {
        // The page still works from REST data; try again on the next subscribe or login.
        setStatus("offline");
    }
}

async function stop() {
    const current = connection;
    connection = null;

    if (current) {
        await current.stop();
    }

    setStatus("offline");
}

// Logging out closes the stream; logging in (re)opens it for active subscribers.
useAuthStore.subscribe((state, previous) => {
    if (!state.token && previous.token) {
        void stop();
    } else if (state.token && !previous.token) {
        void ensureStarted();
    }
});

/** Calls listener for every live reading; returns the unsubscribe function. */
export function subscribeToVitals(listener: Listener): () => void {
    listeners.add(listener);
    void ensureStarted();

    return () => {
        listeners.delete(listener);

        if (listeners.size === 0) {
            void stop();
        }
    };
}
