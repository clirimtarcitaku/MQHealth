import api from "../../../api/axios";
import {
    getApiError,
    getMessageFromPayload,
    isFailedApiResult,
    unwrapApiList,
    unwrapApiResponse,
} from "../../../api/apiResponse";
import type {
    GetUsersParams,
    User,
    UserApprovalResponse,
    UserStatusFilterValue,
} from "../types/user.types";
import type {
    CreateUserRequest,
    CreateUserResponse,
} from "../types/createUser.types";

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

export async function createUser(
    request: CreateUserRequest
): Promise<CreateUserResponse> {
    try {
        const response = await api.post<unknown>("/user", request);

        if (isFailedApiResult(response.data)) {
            return {
                success: false,
                message: getMessageFromPayload(
                    response.data,
                    "Failed to create user."
                ),
            };
        }

        const result = unwrapApiResponse<{ message?: string }>(response.data);

        return {
            success: true,
            message:
                result?.message ||
                "User created successfully.",
        };
    } catch (error) {
        const apiError = getApiError(error);

        return {
            success: false,
            message: apiError.message,
        };
    }
}

export interface UsersPage {
    items: User[];
    totalCount: number;
}

export async function getAllUsers(
    params?: GetUsersParams
): Promise<UsersPage> {
    const response = await api.get<unknown>("/user", {
        params: buildParams(params),
    });

    const page = unwrapApiResponse<Partial<UsersPage> | null>(response.data);

    return {
        items: unwrapApiList<User>(response.data),
        totalCount: page?.totalCount ?? 0,
    };
}

export async function updateUserStatus(
    userId: string,
    status: UserStatusFilterValue
): Promise<UserApprovalResponse> {
    try {
        const response = await api.patch<unknown>(
            `/user/${userId}/status`,
            {
                status,
            }
        );

        if (isFailedApiResult(response.data)) {
            return {
                success: false,
                message: getMessageFromPayload(
                    response.data,
                    "Failed to update user status."
                ),
            };
        }

        const result = unwrapApiResponse<{ message?: string }>(response.data);

        return {
            success: true,
            message:
                result?.message ||
                "User status updated successfully.",
        };
    } catch (error) {
        const apiError = getApiError(error);

        return {
            success: false,
            message: apiError.message,
        };
    }
}

export async function deleteUser(
    userId: string
): Promise<UserApprovalResponse> {
    try {
        const response = await api.delete<unknown>(`/user/${userId}`);

        return {
            success: true,
            message: getMessageFromPayload(
                response.data,
                "User deleted successfully."
            ),
        };
    } catch (error) {
        return {
            success: false,
            message: getApiError(error).message,
        };
    }
}

export async function resetUserPassword(
    userId: string,
    password: string
): Promise<UserApprovalResponse> {
    try {
        const response = await api.post<unknown>(
            `/user/${userId}/reset-password`,
            { password }
        );

        return {
            success: true,
            message: getMessageFromPayload(
                response.data,
                "Temporary password set."
            ),
        };
    } catch (error) {
        const apiError = getApiError(error);

        return {
            success: false,
            message: apiError.errors?.[0] ?? apiError.message,
        };
    }
}