export type UserRole = "Admin" | "Doctor" | "Patient";
export type UserStatus = "Pending" | "Approved" | "Rejected";

export interface User {
    id: string;
    firstName: string;
    lastName: string;
    email: string;
    homeAddress?: string | null;
    role: UserRole;
    status: UserStatus;
    createdAt: string;
    updatedAt: string;
}

export interface GetUsersParams {
    from?: string;
    to?: string;
    search?: string;
    role?: string;
    status?: string;
    sortBy?: string;
    sortDirection?: "asc" | "desc";
    pageIndex?: number;
    pageSize?: number;
}

export interface UserApprovalResponse {
    success: boolean;
    message: string;
}