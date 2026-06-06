export type UserRole = "Admin" | "Doctor" | "Patient" | string;

export interface User {
    id: string;
    firstName: string;
    lastName: string;
    email: string;
    homeAddress?: string | null;
    role: UserRole;
    isApproved: boolean;
    rejected: boolean;
    createdAt: string;
    updatedAt: string;
}

export interface GetUsersParams {
    from?: string;
    to?: string;
    pageIndex?: number;
    pageSize?: number;
}