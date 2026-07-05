import type { UserRole } from "../../../types/UserRole";

export interface RegisterRequest {
    firstName: string;
    lastName: string;
    email: string;
    password: string;
    homeAddress?: string;
    role: UserRole;
    hospitalId: string;
}