import api from "./axios";
import { getApiError, isFailedApiResult, unwrapApiResponse, type ApiError } from "./apiResponse";

/** Thrown by the request helpers; carries the backend's message and status. */
export class ApiRequestError extends Error implements ApiError {
    code: number;
    errors: string[];

    constructor(error: ApiError) {
        super(error.errors?.[0] ?? error.message);
        this.name = "ApiRequestError";
        this.code = error.code;
        this.errors = error.errors ?? [];
    }
}

type Params = Record<string, string | number | boolean | null | undefined | (string | number)[]>;

function toSearchParams(params?: Params): URLSearchParams {
    const searchParams = new URLSearchParams();

    Object.entries(params ?? {}).forEach(([key, value]) => {
        if (value === undefined || value === null || value === "") {
            return;
        }

        if (Array.isArray(value)) {
            value.forEach((item) => searchParams.append(key, String(item)));
        } else {
            searchParams.append(key, String(value));
        }
    });

    return searchParams;
}

async function send<T>(run: () => Promise<{ data: unknown }>): Promise<T> {
    let payload: unknown;

    try {
        payload = (await run()).data;
    } catch (error) {
        throw new ApiRequestError(getApiError(error));
    }

    if (isFailedApiResult(payload)) {
        throw new ApiRequestError({
            code: payload.error?.code ?? payload.statusCode,
            message: payload.error?.message ?? "Request failed.",
            errors: payload.error?.errors ?? [],
        });
    }

    return unwrapApiResponse<T>(payload);
}

/**
 * Typed wrappers around the shared axios instance: they unwrap the
 * backend's { isSuccess, value, error } envelope and throw ApiRequestError
 * on failure, which is what TanStack Query expects.
 */
export const apiGet = <T>(url: string, params?: Params) =>
    send<T>(() => api.get(url, { params: toSearchParams(params) }));

export const apiPost = <T>(url: string, body?: unknown) =>
    send<T>(() => api.post(url, body));

export const apiPut = <T>(url: string, body?: unknown) =>
    send<T>(() => api.put(url, body));

export const apiPatch = <T>(url: string, body?: unknown) =>
    send<T>(() => api.patch(url, body));

export const apiDelete = <T>(url: string) =>
    send<T>(() => api.delete(url));

export function errorMessage(error: unknown, fallback = "Something went wrong."): string {
    return error instanceof Error && error.message ? error.message : fallback;
}
