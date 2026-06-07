import { publicApi } from "../../../api/axios";
import type { LoginRequest } from "../types/LoginRequest";
import type { RegisterRequest } from "../types/RegisterRequest";
import type { AuthResponse } from "../types/AuthResponse";

function getErrorMessage(error: unknown): string {
    if (
        typeof error === "object" &&
        error !== null &&
        "response" in error
    ) {
        const axiosError = error as {
            response?: {
                status?: number;
                data?: {
                    message?: string;
                    title?: string;
                };
            };
        };

        return (
            axiosError.response?.data?.message ||
            axiosError.response?.data?.title ||
            `Request failed with status ${axiosError.response?.status}`
        );
    }

    return "Request failed.";
}

export async function login(
    request: LoginRequest
): Promise<AuthResponse> {
    try {
        const response = await publicApi.post<AuthResponse>(
            "/auth/login",
            request
        );

        return response.data;
    } catch (error) {
        return {
            success: false,
            message: getErrorMessage(error),
        };
    }
}

export async function register(
    request: RegisterRequest
): Promise<AuthResponse> {
    try {
        const response = await publicApi.post<AuthResponse>(
            "/auth/register",
            request
        );

        return response.data;
    } catch (error) {
        return {
            success: false,
            message: getErrorMessage(error),
        };
    }
}