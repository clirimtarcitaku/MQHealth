export interface HospitalConfiguration {
    id: string;
    allowSelfRegistration: boolean;
    requireAdminApproval: boolean;
    isPubliclyVisible: boolean;
    allowPatientDoctorSelectionRequest: boolean;
    numberOfRooms: number;
    numberOfFloors: number;
    bedCapacity: number;
    facilityType?: string | null;
    websiteUrl?: string | null;
    logoUrl?: string | null;
    primaryColor?: string | null;
    secondaryColor?: string | null;
    workingHours?: string | null;
    emergencyContactNumber?: string | null;
    description?: string | null;
    termsAndConditionsUrl?: string | null;
    privacyPolicyUrl?: string | null;
}

export interface HospitalList {
    id: string;
    name: string;
    code: string;
    city?: string | null;
    country?: string | null;
    phoneNumber?: string | null;
    email?: string | null;
    isActive: boolean;
    createdAt: string;
}

export interface HospitalDetail extends HospitalList {
    address?: string | null;
    configuration?: HospitalConfiguration | null;
    updatedAt: string;
}

export interface HospitalConfigurationRequest {
    allowSelfRegistration: boolean;
    requireAdminApproval: boolean;
    isPubliclyVisible: boolean;
    allowPatientDoctorSelectionRequest: boolean;
    numberOfRooms: number;
    numberOfFloors: number;
    bedCapacity: number;
    facilityType?: string | null;
    websiteUrl?: string | null;
    logoUrl?: string | null;
    primaryColor?: string | null;
    secondaryColor?: string | null;
    workingHours?: string | null;
    emergencyContactNumber?: string | null;
    description?: string | null;
    termsAndConditionsUrl?: string | null;
    privacyPolicyUrl?: string | null;
}

export interface CreateHospitalRequest {
    name: string;
    code: string;
    address?: string | null;
    city?: string | null;
    country?: string | null;
    phoneNumber?: string | null;
    email?: string | null;
    isActive: boolean;
    configuration?: HospitalConfigurationRequest | null;
}

export interface UpdateHospitalRequest extends CreateHospitalRequest {
    isConfigurationUpdate?: boolean;
}

export interface GetHospitalsParams {
    search?: string;
    city?: string;
    country?: string;
    isActive?: boolean;
    sortBy?: string;
    sortDirection?: "asc" | "desc";
    pageIndex?: number;
    pageSize?: number;
}

export interface MutationResponse<TData> {
    success: boolean;
    message: string;
    data?: TData;
    code?: number;
    errors?: string[];
}

export interface HospitalLookup {
    id: string;
    name: string;
    code?: string | null;
    city?: string | null;
    country?: string | null;
}

export interface HospitalLookupResponse {
    hospitals: HospitalLookup[];
    availableNames: string[];
    totalCount: number;
}