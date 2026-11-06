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

export interface PatientProfileDetails {
    dateOfBirth?: string | null;
    gender?: string | null;
    genderValue?: Gender | null;
    emergencyContactName?: string | null;
    emergencyContactPhone?: string | null;
    mrn?: string | null;
    isCompleted: boolean;
}

export interface PatientActionResponse {
    success: boolean;
    message: string;
    code?: number;
    errors?: string[];
}

// Metrics and Health Data Types
export interface PatientHealthMetric {
    id: string;
    medicalDeviceId: string;
    deviceName: string;
    measuredAtUtc: string;
    heartRateBpm?: number;
    bodyTemperatureCelsius?: number;
}

export interface PaginatedPatientMetrics {
    items: PatientHealthMetric[];
    totalCount: number;
    pageIndex: number;
    pageSize: number;
    hasNextPage: boolean;
    hasPreviousPage: boolean;
}

export interface PatientKpis {
    lastHeartRateBpm?: number;
    lastHeartRateReadingAt?: string;
    lastBodyTemperatureCelsius?: number;
    lastTemperatureReadingAt?: string;
    averageHeartRateBpm?: number;
    averageBodyTemperatureCelsius?: number;
    totalReadingsCount: number;
    dateRangeFrom: string;
    dateRangeTo: string;
}

export interface PatientDevice {
    id: string;
    deviceIdentifier: string;
    name?: string;
    deviceType: string;
    isActive: boolean;
    lastHeartRateBpm?: number;
    lastBodyTemperatureCelsius?: number;
    lastReadingAtUtc?: string;
    totalReadingsCount: number;
}