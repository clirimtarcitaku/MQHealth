export interface MedicalDevice {
    id: string;
    hospitalId: string;
    patientProfileId?: string | null;
    deviceIdentifier: string;
    name?: string | null;
    deviceType: DeviceTypeEnum;
    isActive: boolean;
    createdAt: string;
    updatedAt: string;
}

export interface MedicalDeviceDetail {
    id: string;
    hospitalId: string;
    patientProfileId?: string | null;
    patientName?: string | null;
    deviceIdentifier: string;
    name?: string | null;
    deviceType: DeviceTypeEnum;
    isActive: boolean;
    healthMetricReadingsCount: number;
    createdAt: string;
    updatedAt: string;
}

export interface PaginatedMedicalDevices {
    items: MedicalDevice[];
    totalCount: number;
    pageIndex: number;
    pageSize: number;
    hasNextPage: boolean;
    hasPreviousPage: boolean;
}

export enum DeviceTypeEnum {
    Unknown = 0,
    GenericSensor = 1,
    SmartWatch = 2,
    Thermometer = 3,
    HeartRateSensor = 4,
    PulseOximeter = 5,
    BloodPressureMonitor = 6,
    ECGMonitor = 7,
    BedsideMonitor = 8,
}

export function deviceTypeToString(type: DeviceTypeEnum): string {
    return DeviceTypeEnum[type] || "Unknown";
}

export interface CreateDeviceRequest {
    deviceIdentifier: string;
    name?: string | null;
    deviceType: DeviceTypeEnum;
    patientProfileId?: string | null;
    isActive: boolean;
}

export interface UpdateDeviceRequest {
    name?: string | null;
    deviceType?: DeviceTypeEnum | null;
    patientProfileId?: string | null;
    isActive?: boolean | null;
}

export interface GetDevicesParams {
    search?: string;
    deviceTypes?: DeviceTypeEnum[];
    isActive?: boolean;
    unassignedOnly?: boolean;
    sortBy?: string;
    sortDirection?: "asc" | "desc";
    pageIndex?: number;
    pageSize?: number;
}

export interface AssignablePatient {
    profileId: string;
    userId: string;
    fullName: string;
    extra?: string | null;
}

export interface DeviceMutationResponse<TData> {
    success: boolean;
    message: string;
    data?: TData;
    code?: number;
    errors?: string[];
}

export interface DeviceHospitalOwner {
    id: string;
    name: string;
    isActive: boolean;
}

export interface DeviceFilters {
    search: string;
    deviceTypes: DeviceTypeEnum[];
    isActive: "all" | "true" | "false";
}
