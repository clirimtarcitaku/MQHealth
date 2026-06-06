import api from "../../../api/axios";
import type { LoginRequest } from "../types/LoginRequest";
import type { RegisterRequest } from "../types/RegisterRequest";
import type { AuthResponse } from "../types/AuthResponse";

export const register = async (
    request: RegisterRequest
): Promise<AuthResponse> => {
    const response = await api.post<AuthResponse>(
        "/auth/register",
        request
    );

    return response.data;
};

export const login = async (
    request: LoginRequest
): Promise<AuthResponse> => {
    const response = await api.post<AuthResponse>(
        "/auth/login",
        request
    );

    return response.data;
};