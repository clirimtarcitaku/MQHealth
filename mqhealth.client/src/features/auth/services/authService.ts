import api, { publicApi, refreshAccessToken } from "../../../api/axios";
import {
    getApiError,
    getMessageFromPayload,
    isFailedApiResult,
    unwrapApiResponse,
} from "../../../api/apiResponse";
import type { LoginRequest } from "../types/LoginRequest";
import type { CheckEmailRequest } from "../types/CheckEmailRequest";
import type { CheckEmailResponse } from "../types/CheckEmailResponse";
import type { ActivateRequest } from "../types/ActivateRequest";
import type { AuthResponse } from "../types/AuthResponse";

interface AuthDto {
    token: string;
    role?: string | null;
}

export async function checkEmail(
    request: CheckEmailRequest
): Promise<CheckEmailResponse> {
    try {
        const response = await api.post<unknown>(
            "/auth/check-email",
            request
        );

        if (isFailedApiResult(response.data)) {
            return {
                success: false,
                message: getMessageFromPayload(
                    response.data,
                    "Could not verify email."
                ),
                requiresPassword: false,
                code: response.data.statusCode,
                errors: response.data.error?.errors ?? [],
            };
        }

        const result =
            unwrapApiResponse<{ requiresPassword: boolean }>(response.data);

        return {
            success: true,
            message: "Email verified successfully.",
            requiresPassword: result.requiresPassword,
        };
    } catch (error) {
        const apiError = getApiError(error);

        return {
            success: false,
            message: apiError.message,
            requiresPassword: false,
            code: apiError.code,
            errors: apiError.errors,
        };
    }
}

export async function activateAccount(
    request: ActivateRequest
): Promise<AuthResponse> {
    try {
        const response = await api.post<unknown>(
            "/auth/activate",
            request
        );

        if (isFailedApiResult(response.data)) {
            return {
                success: false,
                message: getMessageFromPayload(
                    response.data,
                    "Could not activate account."
                ),
                code: response.data.statusCode,
                errors: response.data.error?.errors ?? [],
            };
        }

        const auth = unwrapApiResponse<AuthDto>(response.data);

        return {
            success: true,
            message: "Account activated successfully.",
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

export async function refreshSession(): Promise<AuthResponse> {
    const refreshed = await refreshAccessToken();

    if (refreshed) {
        return {
            success: true,
            message: "Session restored.",
            token: refreshed.token,
            role: refreshed.role || undefined,
        };
    }

    return {
        success: false,
        message: "Session expired. Please log in again.",
    };
}

export async function logout(): Promise<void> {
    try {
        await publicApi.post("/auth/logout");
    } catch {
        // Best-effort: local session state is cleared by the caller regardless.
    }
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
