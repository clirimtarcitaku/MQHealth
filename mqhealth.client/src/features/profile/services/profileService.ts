import api, { API_ORIGIN } from "../../../api/axios";
import type {
    ChangePasswordRequest,
    MessageResponse,
    Profile,
    ProfileResponse,
    UpdateProfileRequest,
    UpdateProfileSettingsRequest,
} from "../types/profile.types";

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
    const token = localStorage.getItem("token");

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

export async function getMyProfile(): Promise<ProfileResponse> {
    const userId = getCurrentUserIdFromToken();

    if (!userId) {
        return {
            success: false,
            message: "Could not identify current user.",
        };
    }

    try {
        const response =
            await api.get<Profile>(`/profile/${userId}`);

        return {
            success: true,
            message: "Profile loaded successfully.",
            profile: response.data,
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
        return {
            success: false,
            message: "Could not identify current user.",
        };
    }

    try {
        const response =
            await api.put<Profile>(
                `/profile/${userId}`,
                request
            );

        return {
            success: true,
            message: "Profile updated successfully.",
            profile: response.data,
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
        return {
            success: false,
            message: "Could not identify current user.",
        };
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
        const response =
            await api.put<Profile>(
                `/profile/${userId}/settings`,
                formData
            );

        return {
            success: true,
            message: "Profile settings updated successfully.",
            profile: response.data,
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
        return {
            success: false,
            message: "Could not identify current user.",
        };
    }

    const formData = new FormData();
    formData.append("file", file);

    try {
        const response =
            await api.post<Profile>(
                `/profile/${userId}/profile-picture`,
                formData
            );

        return {
            success: true,
            message: "Profile picture updated successfully.",
            profile: response.data,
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
        const response =
            await api.put<{ message: string }>(
                `/profile/${userId}/password`,
                request
            );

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