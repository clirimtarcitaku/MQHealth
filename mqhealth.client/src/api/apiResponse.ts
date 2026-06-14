export interface ApiError {
    code: number;
    message: string;
    errors?: string[];
}

export interface ApiResult<T> {
    isSuccess: boolean;
    value?: T | null;
    error?: ApiError | null;
    statusCode: number;
}

type AnyRecord = Record<string, unknown>;

function isRecord(value: unknown): value is AnyRecord {
    return typeof value === "object" && value !== null;
}

function normalizeErrors(errors: unknown): string[] {
    if (Array.isArray(errors)) {
        return errors.map(String);
    }

    if (isRecord(errors)) {
        return Object.values(errors)
            .flatMap((value) => Array.isArray(value) ? value : [value])
            .map(String);
    }

    return [];
}

export function getApiError(error: unknown): ApiError {
    if (isRecord(error) && "response" in error) {
        const axiosError = error as {
            response?: {
                status?: number;
                data?: {
                    code?: number;
                    message?: string;
                    title?: string;
                    errors?: unknown;
                    error?: {
                        code?: number;
                        message?: string;
                        errors?: unknown;
                    };
                };
            };
        };

        const data = axiosError.response?.data;
        const backendError = data?.error;

        return {
            code:
                backendError?.code ??
                data?.code ??
                axiosError.response?.status ??
                400,
            message:
                backendError?.message ||
                data?.message ||
                data?.title ||
                "Request failed.",
            errors: normalizeErrors(
                backendError?.errors ?? data?.errors
            ),
        };
    }

    return {
        code: 400,
        message: "Request failed.",
        errors: [],
    };
}

export function unwrapApiResponse<T>(payload: unknown): T {
    if (isRecord(payload)) {
        if (
            "isSuccess" in payload &&
            payload.isSuccess === true &&
            "value" in payload
        ) {
            return payload.value as T;
        }

        if (payload.value !== undefined) {
            return payload.value as T;
        }

        if (payload.data !== undefined) {
            return payload.data as T;
        }

        if (payload.result !== undefined) {
            return payload.result as T;
        }
    }

    return payload as T;
}

export function unwrapApiList<T>(payload: unknown): T[] {
    const unwrapped = unwrapApiResponse<unknown>(payload);

    if (Array.isArray(unwrapped)) {
        return unwrapped as T[];
    }

    if (isRecord(unwrapped) && Array.isArray(unwrapped.items)) {
        return unwrapped.items as T[];
    }

    return [];
}

export function isFailedApiResult(payload: unknown): payload is ApiResult<unknown> {
    return (
        isRecord(payload) &&
        payload.isSuccess === false
    );
}

export function getMessageFromPayload(
    payload: unknown,
    fallback: string
): string {
    if (isRecord(payload)) {
        if (
            "isSuccess" in payload &&
            payload.isSuccess === false &&
            isRecord(payload.error)
        ) {
            const message = payload.error.message;

            if (typeof message === "string" && message.trim()) {
                return message;
            }
        }
    }

    const unwrapped = unwrapApiResponse<unknown>(payload);

    if (isRecord(unwrapped)) {
        const message = unwrapped.message;

        if (typeof message === "string" && message.trim()) {
            return message;
        }
    }

    return fallback;
}