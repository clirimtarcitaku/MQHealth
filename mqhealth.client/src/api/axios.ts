import axios from "axios";
import { useAuthStore } from "../features/auth/store/authStore";
import { isFailedApiResult, unwrapApiResponse } from "./apiResponse";

export const API_ORIGIN = "https://localhost:7195";

export const publicApi = axios.create({
    baseURL: `${API_ORIGIN}/api`,
    withCredentials: true,
});

const api = axios.create({
    baseURL: `${API_ORIGIN}/api`,
    withCredentials: true,
});

api.interceptors.request.use((config) => {
    const token = useAuthStore.getState().token;

    if (token) {
        config.headers.Authorization = `Bearer ${token}`;
    }

    return config;
});

interface RefreshedSession {
    token: string;
    role: string;
}

let refreshPromise: Promise<RefreshedSession | null> | null = null;

export function refreshAccessToken(): Promise<RefreshedSession | null> {
    if (!refreshPromise) {
        refreshPromise = publicApi
            .post<unknown>("/auth/refresh")
            .then((response) => {
                if (isFailedApiResult(response.data)) {
                    useAuthStore.getState().logout();
                    return null;
                }

                const auth = unwrapApiResponse<{
                    token: string;
                    role?: string;
                }>(response.data);

                useAuthStore.getState().setAuth(
                    auth.token,
                    auth.role ?? ""
                );

                return { token: auth.token, role: auth.role ?? "" };
            })
            .catch(() => {
                useAuthStore.getState().logout();
                return null;
            })
            .finally(() => {
                refreshPromise = null;
            });
    }

    return refreshPromise;
}

api.interceptors.response.use(
    (response) => response,
    async (error) => {
        const originalRequest = error.config;

        const isRefreshCall =
            typeof originalRequest?.url === "string" &&
            originalRequest.url.includes("/auth/refresh");

        if (
            error.response?.status === 401 &&
            originalRequest &&
            !originalRequest._retry &&
            !isRefreshCall
        ) {
            originalRequest._retry = true;

            const refreshed = await refreshAccessToken();

            if (refreshed) {
                originalRequest.headers = originalRequest.headers ?? {};
                originalRequest.headers.Authorization = `Bearer ${refreshed.token}`;

                return api(originalRequest);
            }
        }

        return Promise.reject(error);
    }
);

export default api;
