import api from "../../../api/axios";
import {
    getApiError,
    getMessageFromPayload,
    isFailedApiResult,
    unwrapApiResponse,
} from "../../../api/apiResponse";
import type {
    OnboardingStatusDto,
    OnboardingStatusResponse,
} from "../types/onboarding.types";

export async function getOnboardingStatus(): Promise<OnboardingStatusResponse> {
    try {
        const response = await api.get<unknown>("/onboarding/status");

        if (isFailedApiResult(response.data)) {
            return {
                success: false,
                message: getMessageFromPayload(
                    response.data,
                    "Could not check onboarding status."
                ),
                requiresProfileCompletion: false,
                code: response.data.statusCode,
                errors: response.data.error?.errors ?? [],
            };
        }

        const status =
            unwrapApiResponse<OnboardingStatusDto>(response.data);

        return {
            success: true,
            message: "Onboarding status checked successfully.",
            requiresProfileCompletion:
                status.requiresProfileCompletion,
        };
    } catch (error) {
        const apiError = getApiError(error);

        return {
            success: false,
            message: apiError.message,
            requiresProfileCompletion: false,
            code: apiError.code,
            errors: apiError.errors,
        };
    }
}