import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { apiGet } from "../../../api/request";
import type {
    PaginatedPatientMetrics,
    PatientDevice,
    PatientKpis,
} from "../types/patient.types";

export interface MetricsFilter {
    dateFromUtc?: string;
    dateToUtc?: string;
    sortBy?: string;
    sortDirection?: string;
    pageIndex?: number;
    pageSize?: number;
}

/**
 * Everything derived from the patient's readings lives under this key, so a
 * new live reading refreshes all of it with one invalidation.
 */
export const patientVitalsKey = ["patient", "vitals"] as const;

export function usePatientKpis(dateFromUtc: string, dateToUtc: string, enabled = true) {
    return useQuery({
        queryKey: [...patientVitalsKey, "kpis", dateFromUtc, dateToUtc],
        queryFn: () => apiGet<PatientKpis>("/patients/me/kpis", { dateFromUtc, dateToUtc }),
        enabled,
        placeholderData: keepPreviousData,
    });
}

export function usePatientMetrics(filter: MetricsFilter, enabled = true) {
    return useQuery({
        queryKey: [...patientVitalsKey, "metrics", filter],
        queryFn: () => apiGet<PaginatedPatientMetrics>("/patients/me/metrics", { ...filter }),
        enabled,
        placeholderData: keepPreviousData,
    });
}

export function usePatientDevices() {
    return useQuery({
        queryKey: [...patientVitalsKey, "devices"],
        queryFn: () => apiGet<PatientDevice[]>("/patients/me/devices"),
    });
}

export function usePatientDeviceMetrics(deviceId: string, filter: MetricsFilter) {
    return useQuery({
        queryKey: [...patientVitalsKey, "device-metrics", deviceId, filter],
        queryFn: () =>
            apiGet<PaginatedPatientMetrics>(`/patients/me/devices/${deviceId}/metrics`, { ...filter }),
        placeholderData: keepPreviousData,
    });
}
