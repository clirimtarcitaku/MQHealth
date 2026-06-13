import api from "../../../api/axios";
import type {
    GetUsersParams,
    User,
    UserApprovalResponse,
    UserStatusFilterValue,
} from "../types/user.types";

interface ApiError {
    code: number;
    message: string;
    errors?: string[];
}

function getApiError(error: unknown): ApiError {
    if (
        typeof error === "object" &&
        error !== null &&
        "response" in error
    ) {
        const axiosError = error as {
            response?: {
                status?: number;
                data?: {
                    code?: number;
                    message?: string;
                    errors?: string[];
                    title?: string;
                };
            };
        };

        const data = axiosError.response?.data;

        return {
            code: data?.code ?? axiosError.response?.status ?? 400,
            message:
                data?.message ||
                data?.title ||
                "Request failed.",
            errors: data?.errors ?? [],
        };
    }

    return {
        code: 400,
        message: "Request failed.",
        errors: [],
    };
}

function dateTimeLocalToUtc(value?: string): string | undefined {
    if (!value) {
        return undefined;
    }

    const date = new Date(value);

    if (Number.isNaN(date.getTime())) {
        return undefined;
    }

    return date.toISOString();
}

function buildParams(params?: GetUsersParams): URLSearchParams {
    const searchParams = new URLSearchParams();

    const from = dateTimeLocalToUtc(params?.from);
    const to = dateTimeLocalToUtc(params?.to);

    if (from) {
        searchParams.append("from", from);
    }

    if (to) {
        searchParams.append("to", to);
    }

    if (params?.search) {
        searchParams.append("search", params.search);
    }

    params?.roles?.forEach((role) => {
        searchParams.append("roles", role.toString());
    });

    params?.statuses?.forEach((status) => {
        searchParams.append("statuses", status.toString());
    });

    searchParams.append("sortBy", params?.sortBy || "createdAt");
    searchParams.append("sortDirection", params?.sortDirection || "desc");
    searchParams.append("pageIndex", String(params?.pageIndex ?? 0));
    searchParams.append("pageSize", String(params?.pageSize ?? 10));

    return searchParams;
}

export async function getAllUsers(
    params?: GetUsersParams
): Promise<User[]> {
    const response = await api.get<User[]>("/user", {
        params: buildParams(params),
    });

    return response.data;
}

export async function updateUserStatus(
    userId: string,
    status: UserStatusFilterValue
): Promise<UserApprovalResponse> {
    try {
        const response =
            await api.patch<{ message: string }>(
                `/user/${userId}/status`,
                {
                    status,
                }
            );

        return {
            success: true,
            message: response.data.message,
        };
    } catch (error) {
        const apiError = getApiError(error);

        return {
            success: false,
            message: apiError.message,
        };
    }
}

export async function deleteUser(userId: string): Promise<void> {
    await api.delete(`/user/${userId}`);
}