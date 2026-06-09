export interface AuthResponse {
    success: boolean;
    message: string;
    token?: string;
    role?: string;
    code?: number;
    errors?: string[];
}