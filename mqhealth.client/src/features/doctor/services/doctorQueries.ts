import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { apiGet } from "../../../api/request";
import type {
    DoctorCareAssignment,
    DoctorKpis,
    PaginatedDoctorMetrics,
} from "../types/doctor-dashboard.types";

export function useDoctorAssignments(activeOnly: boolean) {
    return useQuery({
        queryKey: ["doctor", "assignments", activeOnly],
        queryFn: () =>
            apiGet<DoctorCareAssignment[]>("/doctor/dashboard/care-assignments", { activeOnly }),
    });
}

/**
 * Readings of one patient at one hospital. A live reading carries exactly
 * these two ids, so it invalidates every assignment view that shows it.
 */
export const doctorVitalsKey = (patientProfileId: string, hospitalId: string) =>
    ["doctor", "vitals", patientProfileId, hospitalId] as const;

export function useDoctorKpis(assignment: DoctorCareAssignment) {
    return useQuery({
        queryKey: [...doctorVitalsKey(assignment.patientProfileId, assignment.hospitalId), "kpis", assignment.id],
        queryFn: () =>
            apiGet<DoctorKpis>("/doctor/dashboard/kpis", { careAssignmentId: assignment.id }),
    });
}

export function useDoctorMetrics(
    assignment: DoctorCareAssignment,
    params: { sortBy: string; sortDirection: string; pageIndex: number; pageSize: number }
) {
    return useQuery({
        queryKey: [...doctorVitalsKey(assignment.patientProfileId, assignment.hospitalId), "metrics", assignment.id, params],
        queryFn: () =>
            apiGet<PaginatedDoctorMetrics>("/doctor/dashboard/metrics", {
                careAssignmentId: assignment.id,
                ...params,
            }),
        placeholderData: keepPreviousData,
    });
}
