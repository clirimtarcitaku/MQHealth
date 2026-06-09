import api from "../../../api/axios";
import type { LoginRequest } from "../types/LoginRequest";
import type { RegisterRequest } from "../types/RegisterRequest";
import type { AuthResponse } from "../types/AuthResponse";

interface ApiError {
    code: number;
    message: string;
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

export async function login(
    request: LoginRequest
): Promise<AuthResponse> {
    try {
        const response = await api.post<{
            token: string;
            role?: string;
        }>("/auth/login", request);

        return {
            success: true,
            message: "Login successful.",
            token: response.data.token,
            role: response.data.role,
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
        const response = await api.post<{
            message: string;
        }>("/auth/register", request);

        return {
            success: true,
            message: response.data.message,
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