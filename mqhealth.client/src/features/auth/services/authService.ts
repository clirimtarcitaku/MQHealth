import api, { publicApi, refreshAccessToken } from "../../../api/axios";
import { getApiError, unwrapApiResponse } from "../../../api/apiResponse";
import type { LoginRequest } from "../types/LoginRequest";
import type { AuthResponse } from "../types/AuthResponse";

interface AuthDto {
    token: string;
    role?: string | null;
    mustChangePassword?: boolean;
}

export interface ChangePasswordRequest {
    currentPassword: string;
    newPassword: string;
    confirmPassword: string;
}

function toAuthResponse(payload: unknown, message: string): AuthResponse {
    const auth = unwrapApiResponse<AuthDto>(payload);

    return {
        success: true,
        message,
        token: auth.token,
        role: auth.role ?? undefined,
        mustChangePassword: Boolean(auth.mustChangePassword),
    };
}

function toFailure(error: unknown): AuthResponse {
    const apiError = getApiError(error);

    return {
        success: false,
        message: apiError.errors?.[0] ?? apiError.message,
        code: apiError.code,
        errors: apiError.errors,
    };
}

export async function login(
    request: LoginRequest
): Promise<AuthResponse> {
    try {
        const response = await api.post<unknown>("/auth/login", request);

        return toAuthResponse(response.data, "Login successful.");
    } catch (error) {
        return toFailure(error);
    }
}

export async function changePassword(
    request: ChangePasswordRequest
): Promise<AuthResponse> {
    try {
        const response = await api.post<unknown>(
            "/auth/change-password",
            request
        );

        return toAuthResponse(response.data, "Password changed successfully.");
    } catch (error) {
        return toFailure(error);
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
            mustChangePassword: refreshed.mustChangePassword,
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
