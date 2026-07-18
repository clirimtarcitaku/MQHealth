import api from "../../../api/axios";
import {
    getApiError,
    getMessageFromPayload,
    isFailedApiResult,
    unwrapApiResponse,
} from "../../../api/apiResponse";
import type {
    DoctorKpis,
    DoctorPatient,
    PaginatedDoctorMetrics,
} from "../types/doctor-dashboard.types";
import type { ApiResult } from "../../../api/apiResponse";

// ---- Shared response wrapper --------------------------------------------

export interface ServiceResult<T> {
    success: boolean;
    message?: string;
    data?: T;
    code?: number;
    errors?: string[];
}

// ---- Helpers ------------------------------------------------------------

function buildParams(obj: Record<string, string | number | boolean | undefined | null>): string {
    const p = new URLSearchParams();
    for (const [key, value] of Object.entries(obj)) {
        if (value !== undefined && value !== null && value !== "") {
            p.append(key, String(value));
        }
    }
    return p.toString();
}

async function get<T>(url: string): Promise<ServiceResult<T>> {
    try {
        const response = await api.get<ApiResult<T>>(url);
        if (isFailedApiResult(response.data)) {
            return {
                success: false,
                message: getMessageFromPayload(response.data, "Request failed."),
                code: response.data.statusCode,
                errors: response.data.error?.errors ?? [],
            };
        }
        return { success: true, data: unwrapApiResponse<T>(response.data) };
    } catch (err) {
        const e = getApiError(err);
        return { success: false, message: e.message, code: e.code, errors: e.errors };
    }
}

// ---- API calls ----------------------------------------------------------

export async function getDoctorPatients(
    activeOnly: boolean,
    hospitalId?: string
): Promise<ServiceResult<DoctorPatient[]>> {
    const qs = buildParams({ activeOnly, hospitalId });
    return get<DoctorPatient[]>(`/doctor/dashboard/patients?${qs}`);
}

export async function getDoctorKpis(params: {
    activeOnly: boolean;
    dateFromUtc: string;
    dateToUtc: string;
    patientProfileId?: string;
    hospitalId?: string;
}): Promise<ServiceResult<DoctorKpis>> {
    const qs = buildParams(params as Record<string, string | number | boolean | undefined | null>);
    return get<DoctorKpis>(`/doctor/dashboard/kpis?${qs}`);
}

export async function getDoctorMetrics(params: {
    activeOnly: boolean;
    dateFromUtc?: string;
    dateToUtc?: string;
    patientProfileId?: string;
    hospitalId?: string;
    sortBy?: string;
    sortDirection?: string;
    pageIndex?: number;
    pageSize?: number;
}): Promise<ServiceResult<PaginatedDoctorMetrics>> {
    const qs = buildParams(params as Record<string, string | number | boolean | undefined | null>);
    return get<PaginatedDoctorMetrics>(`/doctor/dashboard/metrics?${qs}`);
}
