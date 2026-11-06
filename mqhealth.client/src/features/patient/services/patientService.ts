import api from "../../../api/axios";
import {
    getApiError,
    getMessageFromPayload,
    isFailedApiResult,
    unwrapApiResponse,
} from "../../../api/apiResponse";
import type {
    CompletePatientProfileRequest,
    PatientActionResponse,
    PatientProfileDetails,
} from "../types/patient.types";

interface MessageDto {
    message: string;
}

export async function completePatientProfile(
    request: CompletePatientProfileRequest
): Promise<PatientActionResponse> {
    try {
        const response = await api.put<unknown>(
            "/patient/profile/me",
            request
        );

        if (isFailedApiResult(response.data)) {
            return {
                success: false,
                message: getMessageFromPayload(
                    response.data,
                    "Could not complete patient profile."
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
                "Patient profile saved successfully.",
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

export async function getMyPatientProfile(): Promise<PatientProfileDetails | null> {
    try {
        const response = await api.get<unknown>("/patient/profile/me");

        return unwrapApiResponse<PatientProfileDetails>(response.data);
    } catch {
        return null;
    }
}
