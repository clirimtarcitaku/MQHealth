import axios from "axios";
import { useAuthStore } from "../features/auth/store/authStore";
import { isFailedApiResult, unwrapApiResponse } from "./apiResponse";

// Same origin as the app: the dev server proxies /api and /uploads to the
// backend, so the HttpOnly refresh cookie is first-party.
export const API_ORIGIN = "";

export const publicApi = axios.create({
    baseURL: "/api",
    withCredentials: true,
});

const api = axios.create({
    baseURL: "/api",
    withCredentials: true,
});

api.interceptors.request.use((config) => {
    const token = useAuthStore.getState().token;

    if (token) {
        config.headers.Authorization = `Bearer ${token}`;
    }

    return config;
});

export interface RefreshedSession {
    token: string;
    role: string;
    mustChangePassword: boolean;
}

interface AuthPayload {
    token: string;
    role?: string | null;
    mustChangePassword?: boolean;
}

let refreshPromise: Promise<RefreshedSession | null> | null = null;

async function requestRefresh(): Promise<RefreshedSession | null> {
    try {
        const response = await publicApi.post<unknown>("/auth/refresh");

        if (isFailedApiResult(response.data)) {
            useAuthStore.getState().logout();
            return null;
        }

        const auth = unwrapApiResponse<AuthPayload>(response.data);
        const session: RefreshedSession = {
            token: auth.token,
            role: auth.role ?? "",
            mustChangePassword: Boolean(auth.mustChangePassword),
        };

        useAuthStore.getState().setAuth(
            session.token,
            session.role,
            session.mustChangePassword
        );

        return session;
    } catch {
        useAuthStore.getState().logout();
        return null;
    }
}

/**
 * Exchanges the refresh cookie for a new access token. Concurrent callers in
 * this tab share one request, and the Web Locks API serializes refreshes
 * across tabs so a second tab sends the cookie the first one just rotated.
 */
export function refreshAccessToken(): Promise<RefreshedSession | null> {
    if (!refreshPromise) {
        const run = typeof navigator !== "undefined" && navigator.locks
            ? navigator.locks.request("mqhealth-refresh", requestRefresh)
            : requestRefresh();

        refreshPromise = run.finally(() => {
            refreshPromise = null;
        });
    }

    return refreshPromise;
}

// Refresh about a minute before the access token expires so requests never
// have to fail with a 401 first.
const REFRESH_LEAD_MS = 60_000;
let refreshTimer: ReturnType<typeof setTimeout> | null = null;

function getTokenExpiry(token: string): number | null {
    try {
        const payload = JSON.parse(
            atob(token.split(".")[1].replace(/-/g, "+").replace(/_/g, "/"))
        ) as { exp?: number };

        return typeof payload.exp === "number" ? payload.exp * 1000 : null;
    } catch {
        return null;
    }
}

useAuthStore.subscribe((state, previous) => {
    if (state.token === previous.token) {
        return;
    }

    if (refreshTimer) {
        clearTimeout(refreshTimer);
        refreshTimer = null;
    }

    const expiresAt = state.token ? getTokenExpiry(state.token) : null;

    if (expiresAt) {
        const delay = Math.max(expiresAt - Date.now() - REFRESH_LEAD_MS, 0);
        refreshTimer = setTimeout(() => {
            void refreshAccessToken();
        }, delay);
    }
});

api.interceptors.response.use(
    (response) => response,
    async (error) => {
        const originalRequest = error.config;

        // Auth endpoints report wrong credentials etc. as real 401s; those
        // must not trigger a refresh-and-retry.
        const isAuthCall =
            typeof originalRequest?.url === "string" &&
            originalRequest.url.startsWith("/auth/");

        if (
            error.response?.status === 401 &&
            originalRequest &&
            !originalRequest._retry &&
            !isAuthCall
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
