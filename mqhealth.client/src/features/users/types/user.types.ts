export type UserRole = "Admin" | "Doctor" | "Patient";

export type UserStatus = "Pending" | "Approved" | "Rejected";

export const UserRoleFilterValue = {
    Admin: 0,
    Doctor: 1,
    Patient: 2,
} as const;

export const UserStatusFilterValue = {
    Pending: 0,
    Approved: 1,
    Rejected: 2,
} as const;

export type UserRoleFilterValue =
    typeof UserRoleFilterValue[keyof typeof UserRoleFilterValue];

export type UserStatusFilterValue =
    typeof UserStatusFilterValue[keyof typeof UserStatusFilterValue];

export interface User {
    id: string;
    firstName: string;
    lastName: string;
    email: string;
    homeAddress?: string | null;
    profilePictureUrl?: string | null;
    role: UserRole;
    status: UserStatus;
    createdAt: string;
    updatedAt: string;
}

export interface GetUsersParams {
    from?: string;
    to?: string;
    search?: string;
    roles?: UserRoleFilterValue[];
    statuses?: UserStatusFilterValue[];
    sortBy?: string;
    sortDirection?: "asc" | "desc";
    pageIndex?: number;
    pageSize?: number;
}

export interface UserApprovalResponse {
    success: boolean;
    message: string;
}

export interface UpdateUserStatusRequest {
    status: UserStatusFilterValue;
}