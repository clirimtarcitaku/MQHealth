import api, { API_ORIGIN } from "../../../api/axios";
import type {
    Profile,
    ProfileResponse,
    UpdateProfileRequest,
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

    const response =
        await api.get<ProfileResponse>(`/profile/${userId}`);

    return response.data;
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

    const response =
        await api.put<ProfileResponse>(
            `/profile/${userId}`,
            request
        );

    return response.data;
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

    const response =
        await api.post<ProfileResponse>(
            `/profile/${userId}/profile-picture`,
            formData
        );

    return response.data;
}