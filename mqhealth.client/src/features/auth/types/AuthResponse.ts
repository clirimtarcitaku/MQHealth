export interface AuthResponse {
    success: boolean;
    message: string;
    token?: string;
    role?: string;
    mustChangePassword?: boolean;
    code?: number;
    errors?: string[];
}
