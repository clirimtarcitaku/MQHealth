import api from "../../../api/axios";
import type { User } from "../types/user.types";

interface ApiError {
    code: number;
    message: string;
    errors?: string[];
}

interface BackendResult<T> {
    isSuccess: boolean;
    value?: T | null;
    error?: ApiError | null;
    statusCode: number;
}

interface UsersQueryParams {
    from?: string;
    to?: string;
    pageIndex?: number;
    pageSize?: number;
}

interface MessageResponse {
    success: boolean;
    message: string;
    code?: number;
    errors?: string[];
}

function getApiError(error: unknown): ApiError {
    if (
        typeof error === "object" &&
        error !== null &&
        "response" in error
    ) {
        const axiosError = error as {
            response?: {
                status?: number;
                data?: {
                    code?: number;
                    message?: string;
                    errors?: string[];
                    title?: string;
                };
            };
        };

        const data = axiosError.response?.data;

        return {
            code: data?.code ?? axiosError.response?.status ?? 400,
            message:
                data?.message ||
                data?.title ||
                "Request failed.",
            errors: data?.errors ?? [],
        };
    }

    return {
        code: 400,
        message: "Request failed.",
        errors: [],
    };
}

function buildQuery(params?: UsersQueryParams) {
    const query = new URLSearchParams();

    if (params?.from) {
        query.append("from", params.from);
    }

    if (params?.to) {
        query.append("to", params.to);
    }

    if (params?.pageIndex !== undefined) {
        query.append("pageIndex", params.pageIndex.toString());
    }

    if (params?.pageSize !== undefined) {
        query.append("pageSize", params.pageSize.toString());
    }

    const queryString = query.toString();

    return queryString ? `?${queryString}` : "";
}

export async function getUsers(
    params?: UsersQueryParams
): Promise<User[]> {
    const response =
        await api.get<BackendResult<User[]>>(
            `/user${buildQuery(params)}`
        );

    const result = response.data;

    if (!result.isSuccess || !Array.isArray(result.value)) {
        return [];
    }

    return result.value;
}

export async function getPendingUsers(): Promise<User[]> {
    const response =
        await api.get<BackendResult<User[]>>(
            "/user/pending"
        );

    const result = response.data;

    if (!result.isSuccess || !Array.isArray(result.value)) {
        return [];
    }

    return result.value;
}

export async function approveUser(
    userId: string
): Promise<MessageResponse> {
    try {
        const response =
            await api.put<BackendResult<{ message: string }>>(
                `/user/${userId}/approve`
            );

        const result = response.data;

        if (!result.isSuccess || !result.value) {
            return {
                success: false,
                message:
                    result.error?.message ||
                    "Failed to approve user.",
                code: result.error?.code || result.statusCode,
                errors: result.error?.errors ?? [],
            };
        }

        return {
            success: true,
            message: result.value.message,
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

export async function rejectUser(
    userId: string
): Promise<MessageResponse> {
    try {
        const response =
            await api.put<BackendResult<{ message: string }>>(
                `/user/${userId}/reject`
            );

        const result = response.data;

        if (!result.isSuccess || !result.value) {
            return {
                success: false,
                message:
                    result.error?.message ||
                    "Failed to reject user.",
                code: result.error?.code || result.statusCode,
                errors: result.error?.errors ?? [],
            };
        }

        return {
            success: true,
            message: result.value.message,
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

export async function deleteUser(
    userId: string
): Promise<MessageResponse> {
    try {
        const response =
            await api.delete<BackendResult<{ message: string }>>(
                `/user/${userId}`
            );

        const result = response.data;

        if (!result.isSuccess || !result.value) {
            return {
                success: false,
                message:
                    result.error?.message ||
                    "Failed to delete user.",
                code: result.error?.code || result.statusCode,
                errors: result.error?.errors ?? [],
            };
        }

        return {
            success: true,
            message: result.value.message,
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