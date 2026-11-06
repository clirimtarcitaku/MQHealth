export interface CompleteDoctorProfileRequest {
    specialty: string;
    licenseNumber: string;
    biography?: string;
}

export interface DoctorActionResponse {
    success: boolean;
    message: string;
    code?: number;
    errors?: string[];
}

export interface DoctorProfileDetails {
    specialty?: string | null;
    licenseNumber?: string | null;
    biography?: string | null;
    isCompleted: boolean;
}
