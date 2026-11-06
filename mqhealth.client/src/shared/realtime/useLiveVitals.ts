import { useEffect, useEffectEvent } from "react";
import {
    subscribeToVitals,
    useLiveStatus,
    type LiveStatus,
    type VitalsReading,
} from "./vitalsConnection";

interface LiveVitalsOptions {
    /** Only readings that pass are handled. */
    filter?: (reading: VitalsReading) => boolean;
    /** Bursts are coalesced: onReading runs at most once per interval. */
    throttleMs?: number;
}

/**
 * Runs onReading when a new reading arrives over SignalR (typically to
 * refetch what the view shows) and returns the connection status.
 */
export function useLiveVitals(
    onReading: (reading: VitalsReading) => void,
    { filter, throttleMs = 2000 }: LiveVitalsOptions = {}
): LiveStatus {
    const status = useLiveStatus((state) => state.status);

    const accepts = useEffectEvent((reading: VitalsReading) => !filter || filter(reading));
    const handle = useEffectEvent((reading: VitalsReading) => onReading(reading));

    useEffect(() => {
        let timer: ReturnType<typeof setTimeout> | null = null;
        let latest: VitalsReading | null = null;

        const unsubscribe = subscribeToVitals((reading) => {
            if (!accepts(reading)) {
                return;
            }

            latest = reading;

            timer ??= setTimeout(() => {
                timer = null;

                if (latest) {
                    handle(latest);
                }
            }, throttleMs);
        });

        return () => {
            unsubscribe();

            if (timer) {
                clearTimeout(timer);
            }
        };
    }, [throttleMs]);

    return status;
}
