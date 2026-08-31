import api from "../../../api/axios";
import {
    getApiError,
    getMessageFromPayload,
    isFailedApiResult,
    unwrapApiResponse,
} from "../../../api/apiResponse";
import type {
    PaginatedPatientMetrics,
    PatientKpis,
    PatientDevice,
} from "../types/patient.types";

interface ApiResult<T> {
    data?: T;
    statusCode?: number;
    isSuccess?: boolean;
    error?: {
        errors?: string[];
    };
}

export interface MetricsFilter {
    deviceId?: string;
    dateFromUtc?: string;
    dateToUtc?: string;
    sortBy?: string;
    sortDirection?: string;
    pageIndex?: number;
    pageSize?: number;
}

export interface GetMetricsResponse {
    success: boolean;
    message?: string;
    data?: PaginatedPatientMetrics;
    code?: number;
    errors?: string[];
}

export interface GetKpisResponse {
    success: boolean;
    message?: string;
    data?: PatientKpis;
    code?: number;
    errors?: string[];
}

export interface GetDevicesResponse {
    success: boolean;
    message?: string;
    data?: PatientDevice[];
    code?: number;
    errors?: string[];
}

/**
 * Get paginated health metrics for the current patient
 */
export async function getPatientMetrics(
    filters?: MetricsFilter
): Promise<GetMetricsResponse> {
    try {
        const params = new URLSearchParams();

        if (filters?.deviceId) params.append("deviceId", filters.deviceId);
        if (filters?.dateFromUtc) params.append("dateFromUtc", filters.dateFromUtc);
        if (filters?.dateToUtc) params.append("dateToUtc", filters.dateToUtc);
        if (filters?.sortBy) params.append("sortBy", filters.sortBy);
        if (filters?.sortDirection) params.append("sortDirection", filters.sortDirection);
        if (filters?.pageIndex !== undefined) params.append("pageIndex", String(filters.pageIndex));
        if (filters?.pageSize) params.append("pageSize", String(filters.pageSize));

        const response = await api.get<ApiResult<PaginatedPatientMetrics>>(
            `/patients/me/metrics?${params.toString()}`
        );

        if (isFailedApiResult(response.data)) {
            return {
                success: false,
                message: getMessageFromPayload(response.data, "Failed to fetch metrics."),
                code: response.data.statusCode,
                errors: response.data.error?.errors ?? [],
            };
        }

        const metrics = unwrapApiResponse<PaginatedPatientMetrics>(response.data);

        return {
            success: true,
            message: "Metrics fetched successfully.",
            data: metrics,
        };
    } catch (error) {
        const apiError = getApiError(error);
        return {
            success: false,
            message: apiError.message,
            code: apiError.code,
            errors: apiError.errors,
        };
    }
}

/**
 * Get KPIs for the current patient (last readings and averages)
 */
export async function getPatientKpis(
    dateFromUtc: string,
    dateToUtc: string
): Promise<GetKpisResponse> {
    try {
        const params = new URLSearchParams({
            dateFromUtc,
            dateToUtc,
        });

        const response = await api.get<ApiResult<PatientKpis>>(
            `/patients/me/kpis?${params.toString()}`
        );

        if (isFailedApiResult(response.data)) {
            return {
                success: false,
                message: getMessageFromPayload(response.data, "Failed to fetch KPIs."),
                code: response.data.statusCode,
                errors: response.data.error?.errors ?? [],
            };
        }

        const kpis = unwrapApiResponse<PatientKpis>(response.data);

        return {
            success: true,
            message: "KPIs fetched successfully.",
            data: kpis,
        };
    } catch (error) {
        const apiError = getApiError(error);
        return {
            success: false,
            message: apiError.message,
            code: apiError.code,
            errors: apiError.errors,
        };
    }
}

/**
 * Get all devices assigned to the current patient
 */
export async function getPatientDevices(): Promise<GetDevicesResponse> {
    try {
        const response = await api.get<ApiResult<PatientDevice[]>>(
            "/patients/me/devices"
        );

        if (isFailedApiResult(response.data)) {
            return {
                success: false,
                message: getMessageFromPayload(response.data, "Failed to fetch devices."),
                code: response.data.statusCode,
                errors: response.data.error?.errors ?? [],
            };
        }

        const devices = unwrapApiResponse<PatientDevice[]>(response.data);

        return {
            success: true,
            message: "Devices fetched successfully.",
            data: devices,
        };
    } catch (error) {
        const apiError = getApiError(error);
        return {
            success: false,
            message: apiError.message,
            code: apiError.code,
            errors: apiError.errors,
        };
    }
}

/**
 * Get all metrics for a specific device assigned to the current patient
 */
export async function getPatientDeviceMetrics(
    deviceId: string,
    filters?: Omit<MetricsFilter, "deviceId">
): Promise<GetMetricsResponse> {
    try {
        const params = new URLSearchParams();

        if (filters?.dateFromUtc) params.append("dateFromUtc", filters.dateFromUtc);
        if (filters?.dateToUtc) params.append("dateToUtc", filters.dateToUtc);
        if (filters?.sortBy) params.append("sortBy", filters.sortBy);
        if (filters?.sortDirection) params.append("sortDirection", filters.sortDirection);
        if (filters?.pageIndex !== undefined) params.append("pageIndex", String(filters.pageIndex));
        if (filters?.pageSize) params.append("pageSize", String(filters.pageSize));

        const response = await api.get<ApiResult<PaginatedPatientMetrics>>(
            `/patients/me/devices/${deviceId}/metrics?${params.toString()}`
        );

        if (isFailedApiResult(response.data)) {
            return {
                success: false,
                message: getMessageFromPayload(response.data, "Failed to fetch device metrics."),
                code: response.data.statusCode,
                errors: response.data.error?.errors ?? [],
            };
        }

        const metrics = unwrapApiResponse<PaginatedPatientMetrics>(response.data);

        return {
            success: true,
            message: "Device metrics fetched successfully.",
            data: metrics,
        };
    } catch (error) {
        const apiError = getApiError(error);
        return {
            success: false,
            message: apiError.message,
            code: apiError.code,
            errors: apiError.errors,
        };
    }
}
