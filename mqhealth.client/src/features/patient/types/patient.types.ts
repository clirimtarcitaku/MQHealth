export const Gender = {
    Male: 0,
    Female: 1,
    Other: 2,
} as const;

export type Gender = typeof Gender[keyof typeof Gender];

export interface CompletePatientProfileRequest {
    dateOfBirth: string;
    gender: Gender;
    emergencyContactName: string;
    emergencyContactPhone: string;
}

export interface PatientActionResponse {
    success: boolean;
    message: string;
    code?: number;
    errors?: string[];
}