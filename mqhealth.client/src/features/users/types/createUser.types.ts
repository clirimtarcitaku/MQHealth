import type { UserRoleFilterValue } from "./user.types";

export interface CreateUserRequest {
    firstName: string;
    lastName: string;
    email: string;
    password: string;
    homeAddress?: string;
    role: UserRoleFilterValue;
    hospitalId: string;
}

export interface CreateUserResponse {
    success: boolean;
    message: string;
}
