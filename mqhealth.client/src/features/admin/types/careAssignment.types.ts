export interface CareAssignmentDto {
    id: string;
    doctorProfileId: string;
    doctorFullName: string;
    doctorSpecialty?: string;
    patientProfileId: string;
    patientFullName: string;
    patientMrn?: string;
    hospitalId: string;
    hospitalName: string;
    status: 'Active' | 'Ended';
    assignedAt: string;
    endedAt?: string;
    notes?: string;
    assignedByUserId?: string;
    assignedByFullName?: string;
}

export interface AssignablePersonDto {
    profileId: string;
    userId: string;
    fullName: string;
    extra?: string;
}

export interface PaginatedCareAssignmentsDto {
    items: CareAssignmentDto[];
    totalCount: number;
    pageIndex: number;
    pageSize: number;
}

export interface CreateAssignmentRequest {
    doctorProfileId: string;
    patientProfileId: string;
    hospitalId: string;
    notes?: string;
}
