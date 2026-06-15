export interface OnboardingStatusDto {
    requiresProfileCompletion: boolean;
}

export interface OnboardingStatusResponse {
    success: boolean;
    message: string;
    requiresProfileCompletion: boolean;
    code?: number;
    errors?: string[];
}