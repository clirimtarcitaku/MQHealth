import api from '../../../api/axios';
import {
    getApiError,
    getMessageFromPayload,
    isFailedApiResult,
    unwrapApiResponse,
} from '../../../api/apiResponse';
import type { ApiResult } from '../../../api/apiResponse';
import type {
    PaginatedCareAssignmentsDto,
    AssignablePersonDto,
    CareAssignmentDto,
    CreateAssignmentRequest,
} from '../types/careAssignment.types';

export interface ServiceResult<T> {
    success: boolean;
    message?: string;
    data?: T;
    code?: number;
    errors?: string[];
}

function buildParams(obj: Record<string, string | number | boolean | undefined | null>): string {
    const p = new URLSearchParams();
    for (const [key, value] of Object.entries(obj)) {
        if (value !== undefined && value !== null && value !== '') {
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
                message: getMessageFromPayload(response.data, 'Request failed.'),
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

async function post<T>(url: string, body: unknown): Promise<ServiceResult<T>> {
    try {
        const response = await api.post<ApiResult<T>>(url, body);
        if (isFailedApiResult(response.data)) {
            return {
                success: false,
                message: getMessageFromPayload(response.data, 'Request failed.'),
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

async function patch<T>(url: string, body?: unknown): Promise<ServiceResult<T>> {
    try {
        const response = await api.patch<ApiResult<T>>(url, body ?? {});
        if (isFailedApiResult(response.data)) {
            return {
                success: false,
                message: getMessageFromPayload(response.data, 'Request failed.'),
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

export async function getCareAssignments(params: {
    doctorProfileId?: string;
    patientProfileId?: string;
    hospitalId?: string;
    status?: string;
    search?: string;
    sortBy?: string;
    sortDirection?: string;
    pageIndex?: number;
    pageSize?: number;
}): Promise<ServiceResult<PaginatedCareAssignmentsDto>> {
    const qs = buildParams(params);
    return get<PaginatedCareAssignmentsDto>(`/admin/care-assignments?${qs}`);
}

export async function getDoctorsForAssignment(hospitalId: string, search?: string): Promise<ServiceResult<AssignablePersonDto[]>> {
    const params = new URLSearchParams();
    params.set('hospitalId', hospitalId);
    if (search) params.set('search', search);
    return get<AssignablePersonDto[]>(`/admin/care-assignments/doctors?${params}`);
}

export async function getPatientsForAssignment(hospitalId: string, search?: string): Promise<ServiceResult<AssignablePersonDto[]>> {
    const params = new URLSearchParams();
    params.set('hospitalId', hospitalId);
    if (search) params.set('search', search);
    return get<AssignablePersonDto[]>(`/admin/care-assignments/patients?${params}`);
}

export async function createCareAssignment(data: CreateAssignmentRequest): Promise<ServiceResult<CareAssignmentDto>> {
    return post<CareAssignmentDto>('/admin/care-assignments', data);
}

export async function endCareAssignment(id: string): Promise<ServiceResult<CareAssignmentDto>> {
    return patch<CareAssignmentDto>(`/admin/care-assignments/${id}/end`);
}
