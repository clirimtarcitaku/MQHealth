import api from "../../../api/axios";
import {
    getApiError,
    getMessageFromPayload,
    isFailedApiResult,
    unwrapApiResponse,
} from "../../../api/apiResponse";
import type { LoginRequest } from "../types/LoginRequest";
import type { RegisterRequest } from "../types/RegisterRequest";
import type { AuthResponse } from "../types/AuthResponse";

interface AuthDto {
    token: string;
    role?: string | null;
}

interface MessageDto {
    message: string;
}

export async function login(
    request: LoginRequest
): Promise<AuthResponse> {
    try {
        const response = await api.post<unknown>(
            "/auth/login",
            request
        );

        if (isFailedApiResult(response.data)) {
            return {
                success: false,
                message: getMessageFromPayload(
                    response.data,
                    "Login failed."
                ),
                code: response.data.statusCode,
                errors: response.data.error?.errors ?? [],
            };
        }

        const auth = unwrapApiResponse<AuthDto>(response.data);

        return {
            success: true,
            message: "Login successful.",
            token: auth.token,
            role: auth.role ?? undefined,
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
        const response = await api.post<unknown>(
            "/auth/register",
            request
        );

        if (isFailedApiResult(response.data)) {
            return {
                success: false,
                message: getMessageFromPayload(
                    response.data,
                    "Registration failed."
                ),
                code: response.data.statusCode,
                errors: response.data.error?.errors ?? [],
            };
        }

        const result = unwrapApiResponse<MessageDto>(response.data);

        return {
            success: true,
            message:
                result?.message ||
                "Registration successful. Wait for admin approval.",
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