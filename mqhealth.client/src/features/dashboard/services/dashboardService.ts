import api from "../../../api/axios";
import {
    getApiError,
    getMessageFromPayload,
    isFailedApiResult,
    unwrapApiResponse,
} from "../../../api/apiResponse";
import type { ApiResult } from "../../../api/apiResponse";
import type {
    DashboardDoctor,
    DashboardDoctorsParams,
    DashboardDoctorsSummary,
    DashboardHospitalsParams,
    DashboardHospitalsSummary,
    DashboardPatient,
    DashboardPatientsParams,
    DashboardPatientsSummary,
    PaginatedDashboardDoctors,
    PaginatedDashboardHospitals,
    PaginatedDashboardPatients,
} from "../types/dashboard.types";

// ---- Shared response wrapper --------------------------------------------

export interface ServiceResult<T> {
    success: boolean;
    message?: string;
    data?: T;
    code?: number;
    errors?: string[];
}

// ---- Helpers --------------------------------------------------------------

function buildParams(
    obj: Record<string, string | number | boolean | undefined | null>
): string {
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

// ---- Hospitals ------------------------------------------------------------

export async function getDashboardHospitals(
    params: DashboardHospitalsParams
): Promise<ServiceResult<PaginatedDashboardHospitals>> {
    const qs = buildParams(params as Record<string, string | number | boolean | undefined | null>);
    return get<PaginatedDashboardHospitals>(`/admin/dashboard/hospitals?${qs}`);
}

export async function getDashboardHospitalsSummary(): Promise<
    ServiceResult<DashboardHospitalsSummary>
> {
    return get<DashboardHospitalsSummary>("/admin/dashboard/hospitals/summary");
}

// ---- Doctors ----------------------------------------------------------------

export async function getDashboardDoctors(
    params: DashboardDoctorsParams
): Promise<ServiceResult<PaginatedDashboardDoctors>> {
    const qs = buildParams(params as Record<string, string | number | boolean | undefined | null>);
    return get<PaginatedDashboardDoctors>(`/admin/dashboard/doctors?${qs}`);
}

export async function getDashboardDoctorsSummary(): Promise<
    ServiceResult<DashboardDoctorsSummary>
> {
    return get<DashboardDoctorsSummary>("/admin/dashboard/doctors/summary");
}

export async function getDashboardDoctorById(
    doctorId: string
): Promise<ServiceResult<DashboardDoctor>> {
    return get<DashboardDoctor>(`/admin/dashboard/doctors/${doctorId}`);
}

// ---- Patients -----------------------------------------------------------------

export async function getDashboardPatients(
    params: DashboardPatientsParams
): Promise<ServiceResult<PaginatedDashboardPatients>> {
    const qs = buildParams(params as Record<string, string | number | boolean | undefined | null>);
    return get<PaginatedDashboardPatients>(`/admin/dashboard/patients?${qs}`);
}

export async function getDashboardPatientsSummary(): Promise<
    ServiceResult<DashboardPatientsSummary>
> {
    return get<DashboardPatientsSummary>("/admin/dashboard/patients/summary");
}

export async function getDashboardPatientById(
    patientId: string
): Promise<ServiceResult<DashboardPatient>> {
    return get<DashboardPatient>(`/admin/dashboard/patients/${patientId}`);
}
