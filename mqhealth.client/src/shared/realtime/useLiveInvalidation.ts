import { useQueryClient, type QueryKey } from "@tanstack/react-query";
import { useLiveVitals } from "./useLiveVitals";
import type { LiveStatus, VitalsReading } from "./vitalsConnection";

/**
 * Refetches the cached queries a new reading affects. Views just read their
 * queries; the page decides which keys a reading touches.
 */
export function useLiveInvalidation(
    keysFor: (reading: VitalsReading) => QueryKey[]
): LiveStatus {
    const queryClient = useQueryClient();

    return useLiveVitals((reading) => {
        keysFor(reading).forEach((queryKey) => {
            void queryClient.invalidateQueries({ queryKey });
        });
    });
}
