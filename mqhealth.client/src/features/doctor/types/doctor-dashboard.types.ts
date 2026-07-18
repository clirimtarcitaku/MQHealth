// ---- Patients (filter dropdown) ----------------------------------------

export interface DoctorPatient {
    patientProfileId: string;
    userId: string;
    fullName: string;
    mrn?: string;
    hospitalId: string;
    hospitalName: string;
    assignmentStatus: string;
    assignedAt: string;
}

// ---- KPIs ---------------------------------------------------------------

export interface DoctorKpis {
    averageHeartRateBpm?: number;
    averageBodyTemperatureCelsius?: number;
    minHeartRateBpm?: number;
    maxHeartRateBpm?: number;
    minBodyTemperatureCelsius?: number;
    maxBodyTemperatureCelsius?: number;
    lastHeartRateBpm?: number;
    lastHeartRateReadingAt?: string;
    lastBodyTemperatureCelsius?: number;
    lastTemperatureReadingAt?: string;
    // live state — only populated when a single patient is selected
    liveHeartRateBpm?: number;
    liveBodyTemperatureCelsius?: number;
    liveMeasuredAt?: string;
    totalReadingsCount: number;
    patientCount: number;
    dateRangeFrom: string;
    dateRangeTo: string;
}

// ---- Metrics table row --------------------------------------------------

export interface DoctorMetricRow {
    id: string;
    medicalDeviceId: string;
    deviceName: string;
    measuredAtUtc: string;
    heartRateBpm?: number;
    bodyTemperatureCelsius?: number;
    patientProfileId?: string;
    patientFullName?: string;
}

export interface PaginatedDoctorMetrics {
    items: DoctorMetricRow[];
    totalCount: number;
    pageIndex: number;
    pageSize: number;
    hasNextPage: boolean;
    hasPreviousPage: boolean;
}

// ---- Shared filter state ------------------------------------------------

export type DatePreset = "today" | "yesterday" | "last7" | "last30" | "custom";

export interface DoctorFilters {
    patientProfileId?: string;
    hospitalId?: string;
    preset: DatePreset;
    customFrom: string;
    customTo: string;
}
