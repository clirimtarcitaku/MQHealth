import api from "../../../api/axios";
import {
    getApiError,
    getMessageFromPayload,
    isFailedApiResult,
    unwrapApiResponse,
} from "../../../api/apiResponse";
import type {
    CompleteDoctorProfileRequest,
    DoctorActionResponse,
} from "../types/doctor.types";

interface MessageDto {
    message: string;
}

export async function completeDoctorProfile(
    request: CompleteDoctorProfileRequest
): Promise<DoctorActionResponse> {
    try {
        const response = await api.put<unknown>(
            "/doctor/profile/me",
            request
        );

        if (isFailedApiResult(response.data)) {
            return {
                success: false,
                message: getMessageFromPayload(
                    response.data,
                    "Could not complete doctor profile."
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
                "Doctor profile completed successfully.",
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