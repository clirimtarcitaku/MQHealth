import api, { API_ORIGIN } from "../../../api/axios";
import {
    getApiError,
    getMessageFromPayload,
    isFailedApiResult,
    unwrapApiResponse,
} from "../../../api/apiResponse";
import type {
    Profile,
    ProfileResponse,
    UpdateProfileRequest,
} from "../types/profile.types";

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

function toProfileResponse(
    payload: unknown,
    successMessage: string,
    failureMessage: string
): ProfileResponse {
    if (isFailedApiResult(payload)) {
        return {
            success: false,
            message: getMessageFromPayload(payload, failureMessage),
            code: payload.statusCode,
            errors: payload.error?.errors ?? [],
        };
    }

    return {
        success: true,
        message: successMessage,
        profile: unwrapApiResponse<Profile>(payload),
    };
}

function toFailure(error: unknown): ProfileResponse {
    const apiError = getApiError(error);

    return {
        success: false,
        message: apiError.message,
        code: apiError.code,
        errors: apiError.errors,
    };
}

export async function getMyProfile(): Promise<ProfileResponse> {
    try {
        const response = await api.get<unknown>("/profile/me");

        return toProfileResponse(
            response.data,
            "Profile loaded successfully.",
            "Could not load profile."
        );
    } catch (error) {
        return toFailure(error);
    }
}

/**
 * Saves name, address and optionally a new profile picture in one request.
 * Password changes use changePassword from the auth service.
 */
export async function updateMyProfile(
    request: UpdateProfileRequest
): Promise<ProfileResponse> {
    const formData = new FormData();

    formData.append("firstName", request.firstName);
    formData.append("lastName", request.lastName);

    if (request.homeAddress) {
        formData.append("homeAddress", request.homeAddress);
    }

    if (request.profilePictureFile) {
        formData.append("profilePicture", request.profilePictureFile);
    }

    try {
        const response = await api.put<unknown>("/profile/me", formData);

        return toProfileResponse(
            response.data,
            "Profile updated successfully.",
            "Could not update profile."
        );
    } catch (error) {
        return toFailure(error);
    }
}
