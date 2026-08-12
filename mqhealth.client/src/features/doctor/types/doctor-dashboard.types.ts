// ---- Care assignments (top-level patient roster table) ------------------

export interface DoctorCareAssignment {
    id: string;
    patientProfileId: string;
    patientFullName: string;
    patientMrn?: string;
    hospitalId: string;
    hospitalName: string;
    status: string;
    assignedAt: string;
    endedAt?: string;
    notes?: string;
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
    // live state — only populated when the assignment is currently active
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
}

export interface PaginatedDoctorMetrics {
    items: DoctorMetricRow[];
    totalCount: number;
    pageIndex: number;
    pageSize: number;
    hasNextPage: boolean;
    hasPreviousPage: boolean;
}
