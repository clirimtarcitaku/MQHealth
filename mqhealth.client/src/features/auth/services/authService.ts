import api from "../../../api/axios";
import type { LoginRequest } from "../types/LoginRequest";
import type { RegisterRequest } from "../types/RegisterRequest";
import type { AuthResponse } from "../types/AuthResponse";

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

interface AuthDto {
    token: string;
    role?: string | null;
}

interface MessageDto {
    message: string;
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

function mapBackendFailure<T>(
    result: BackendResult<T>,
    fallbackMessage: string
): AuthResponse {
    return {
        success: false,
        message:
            result.error?.message ||
            fallbackMessage,
        code:
            result.error?.code ||
            result.statusCode ||
            400,
        errors:
            result.error?.errors ?? [],
    };
}

export async function login(
    request: LoginRequest
): Promise<AuthResponse> {
    try {
        const response =
            await api.post<BackendResult<AuthDto>>(
                "/auth/login",
                request
            );

        const result = response.data;

        if (!result.isSuccess || !result.value) {
            return mapBackendFailure(
                result,
                "Login failed."
            );
        }

        return {
            success: true,
            message: "Login successful.",
            token: result.value.token,
            role: result.value.role ?? undefined,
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

export async function register(
    request: RegisterRequest
): Promise<AuthResponse> {
    try {
        const response =
            await api.post<BackendResult<MessageDto>>(
                "/auth/register",
                request
            );

        const result = response.data;

        if (!result.isSuccess || !result.value) {
            return mapBackendFailure(
                result,
                "Registration failed."
            );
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