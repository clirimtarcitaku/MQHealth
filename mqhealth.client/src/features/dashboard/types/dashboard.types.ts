// ---- Shared -----------------------------------------------------------

export interface DashboardHospitalRef {
    id: string;
    name: string;
}

// ---- Hospitals ----------------------------------------------------------

export interface DashboardHospital {
    id: string;
    name: string;
    code: string;
    city?: string;
    country?: string;
    isActive: boolean;
    roomCount: number;
    activeDoctorCount: number;
    memberDoctorCount: number;
    activePatientCount: number;
    memberPatientCount: number;
    createdAt: string;
}

export interface PaginatedDashboardHospitals {
    items: DashboardHospital[];
    totalCount: number;
    pageIndex: number;
    pageSize: number;
}

export interface DashboardHospitalsSummary {
    totalHospitals: number;
    activeHospitals: number;
    totalRooms: number;
    totalActiveCareAssignments: number;
}

// ---- Doctors --------------------------------------------------------------

export interface DashboardDoctor {
    id: string;
    userId: string;
    fullName: string;
    email?: string;
    specialty?: string;
    licenseNumber?: string;
    activePatientCount: number;
    assignmentHospitals: DashboardHospitalRef[];
    membershipHospitals: DashboardHospitalRef[];
    createdAt: string;
}

export interface PaginatedDashboardDoctors {
    items: DashboardDoctor[];
    totalCount: number;
    pageIndex: number;
    pageSize: number;
}

export interface DashboardDoctorsSummary {
    totalDoctors: number;
    doctorsWithActivePatients: number;
    totalActiveAssignments: number;
}

// ---- Patients -------------------------------------------------------------

export interface DashboardPatient {
    id: string;
    userId: string;
    fullName: string;
    email?: string;
    mrn?: string;
    csn?: string;
    dateOfBirth?: string;
    gender?: string;
    activeDoctorCount: number;
    assignmentHospitals: DashboardHospitalRef[];
    membershipHospitals: DashboardHospitalRef[];
    createdAt: string;
}

export interface PaginatedDashboardPatients {
    items: DashboardPatient[];
    totalCount: number;
    pageIndex: number;
    pageSize: number;
}

export interface DashboardPatientsSummary {
    totalPatients: number;
    patientsWithActiveDoctor: number;
    totalActiveAssignments: number;
}

// ---- Filter/sort param shapes ---------------------------------------------

export interface DashboardHospitalsParams {
    search?: string;
    isActive?: boolean;
    sortBy?: string;
    sortDirection?: "asc" | "desc";
    pageIndex?: number;
    pageSize?: number;
}

export interface DashboardDoctorsParams {
    search?: string;
    hospitalId?: string;
    specialty?: string;
    sortBy?: string;
    sortDirection?: "asc" | "desc";
    pageIndex?: number;
    pageSize?: number;
}

export interface DashboardPatientsParams {
    search?: string;
    hospitalId?: string;
    gender?: string;
    sortBy?: string;
    sortDirection?: "asc" | "desc";
    pageIndex?: number;
    pageSize?: number;
}
