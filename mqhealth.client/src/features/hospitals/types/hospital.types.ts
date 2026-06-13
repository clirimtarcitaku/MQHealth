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

export interface UpdateHospitalRequest extends CreateHospitalRequest { }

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

export interface Room {
    id: string;
    hospitalId: string;
    patientProfileId?: string | null;
    roomNumber: string;
    floorNumber?: number | null;
    department?: string | null;
    roomType?: string | null;
    capacity: number;
    isActive: boolean;
    createdAt: string;
    updatedAt: string;
}

export interface CreateRoomRequest {
    patientProfileId?: string | null;
    roomNumber: string;
    floorNumber?: number | null;
    department?: string | null;
    roomType?: string | null;
    capacity: number;
    isActive: boolean;
}

export interface UpdateRoomRequest extends CreateRoomRequest { }

export interface GetRoomsParams {
    search?: string;
    department?: string;
    isActive?: boolean;
    isOccupied?: boolean;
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