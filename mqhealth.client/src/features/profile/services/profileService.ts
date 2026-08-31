import api, { API_ORIGIN } from "../../../api/axios";
import { useAuthStore } from "../../auth/store/authStore";
import {
    getApiError,
    getMessageFromPayload,
    isFailedApiResult,
    unwrapApiResponse,
} from "../../../api/apiResponse";
import type {
    ChangePasswordRequest,
    MessageResponse,
    Profile,
    ProfileResponse,
    UpdateProfileRequest,
    UpdateProfileSettingsRequest,
} from "../types/profile.types";

function decodeJwtPayload(token: string): Record<string, unknown> | null {
    try {
        const payload = token.split(".")[1];

        if (!payload) {
            return null;
        }

        const base64 = payload
            .replace(/-/g, "+")
            .replace(/_/g, "/");

        const jsonPayload = decodeURIComponent(
            window
                .atob(base64)
                .split("")
                .map((char) => {
                    return `%${`00${char.charCodeAt(0).toString(16)}`.slice(-2)}`;
                })
                .join("")
        );

        return JSON.parse(jsonPayload);
    } catch {
        return null;
    }
}

export function getCurrentUserIdFromToken(): string | null {
    const token = useAuthStore.getState().token;

    if (!token) {
        return null;
    }

    const payload = decodeJwtPayload(token);

    if (!payload) {
        return null;
    }

    const nameIdentifierClaim =
        "http://schemas.xmlsoap.org/ws/2005/05/identity/claims/nameidentifier";

    const userId =
        payload[nameIdentifierClaim] ||
        payload.sub ||
        payload.nameid;

    if (typeof userId !== "string") {
        return null;
    }

    return userId;
}

export function getProfilePictureSrc(
    profile?: Pick<Profile, "profilePictureUrl"> | null
): string | null {
    if (!profile?.profilePictureUrl) {
        return null;
    }

    if (profile.profilePictureUrl.startsWith("http")) {
        return profile.profilePictureUrl;
    }

    return `${API_ORIGIN}${profile.profilePictureUrl}`;
}

function missingUserResponse(): ProfileResponse {
    return {
        success: false,
        message: "Could not identify current user.",
    };
}

export async function getMyProfile(): Promise<ProfileResponse> {
    const userId = getCurrentUserIdFromToken();

    if (!userId) {
        return missingUserResponse();
    }

    try {
        const response = await api.get<unknown>(
            `/profile/${userId}`
        );

        if (isFailedApiResult(response.data)) {
            return {
                success: false,
                message: getMessageFromPayload(
                    response.data,
                    "Could not load profile."
                ),
                code: response.data.statusCode,
                errors: response.data.error?.errors ?? [],
            };
        }

        return {
            success: true,
            message: "Profile loaded successfully.",
            profile: unwrapApiResponse<Profile>(response.data),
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

export async function updateMyProfile(
    request: UpdateProfileRequest
): Promise<ProfileResponse> {
    const userId = getCurrentUserIdFromToken();

    if (!userId) {
        return missingUserResponse();
    }

    try {
        const response = await api.put<unknown>(
            `/profile/${userId}`,
            request
        );

        if (isFailedApiResult(response.data)) {
            return {
                success: false,
                message: getMessageFromPayload(
                    response.data,
                    "Could not update profile."
                ),
                code: response.data.statusCode,
                errors: response.data.error?.errors ?? [],
            };
        }

        return {
            success: true,
            message: "Profile updated successfully.",
            profile: unwrapApiResponse<Profile>(response.data),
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

export async function updateMyProfileSettings(
    request: UpdateProfileSettingsRequest
): Promise<ProfileResponse> {
    const userId = getCurrentUserIdFromToken();

    if (!userId) {
        return missingUserResponse();
    }

    const formData = new FormData();

    formData.append("firstName", request.firstName);
    formData.append("lastName", request.lastName);

    if (request.homeAddress) {
        formData.append("homeAddress", request.homeAddress);
    }

    if (request.profilePictureFile) {
        formData.append("profilePicture", request.profilePictureFile);
    }

    if (request.currentPassword) {
        formData.append("currentPassword", request.currentPassword);
    }

    if (request.newPassword) {
        formData.append("newPassword", request.newPassword);
    }

    if (request.confirmPassword) {
        formData.append("confirmPassword", request.confirmPassword);
    }

    try {
        const response = await api.put<unknown>(
            `/profile/${userId}/settings`,
            formData
        );

        if (isFailedApiResult(response.data)) {
            return {
                success: false,
                message: getMessageFromPayload(
                    response.data,
                    "Could not update profile settings."
                ),
                code: response.data.statusCode,
                errors: response.data.error?.errors ?? [],
            };
        }

        return {
            success: true,
            message: "Profile settings updated successfully.",
            profile: unwrapApiResponse<Profile>(response.data),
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

export async function uploadMyProfilePicture(
    file: File
): Promise<ProfileResponse> {
    const userId = getCurrentUserIdFromToken();

    if (!userId) {
        return missingUserResponse();
    }

    const formData = new FormData();
    formData.append("file", file);

    try {
        const response = await api.post<unknown>(
            `/profile/${userId}/profile-picture`,
            formData
        );

        if (isFailedApiResult(response.data)) {
            return {
                success: false,
                message: getMessageFromPayload(
                    response.data,
                    "Could not update profile picture."
                ),
                code: response.data.statusCode,
                errors: response.data.error?.errors ?? [],
            };
        }

        return {
            success: true,
            message: "Profile picture updated successfully.",
            profile: unwrapApiResponse<Profile>(response.data),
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

export async function changeMyPassword(
    request: ChangePasswordRequest
): Promise<MessageResponse> {
    const userId = getCurrentUserIdFromToken();

    if (!userId) {
        return {
            success: false,
            message: "Could not identify current user.",
        };
    }

    try {
        const response = await api.put<unknown>(
            `/profile/${userId}/password`,
            request
        );

        if (isFailedApiResult(response.data)) {
            return {
                success: false,
                message: getMessageFromPayload(
                    response.data,
                    "Could not change password."
                ),
                code: response.data.statusCode,
                errors: response.data.error?.errors ?? [],
            };
        }

        const result = unwrapApiResponse<{ message?: string }>(response.data);

        return {
            success: true,
            message:
                result?.message ||
                "Password changed successfully.",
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