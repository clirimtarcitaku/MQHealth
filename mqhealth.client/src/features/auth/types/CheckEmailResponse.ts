export interface CheckEmailResponse {
    success: boolean;
    message: string;
    requiresPassword: boolean;
    code?: number;
    errors?: string[];
}
