import api from "../../../api/axios";
import type {
    GetUsersParams,
    User,
    UserApprovalResponse,
} from "../types/user.types";

function buildParams(params?: GetUsersParams) {
    return {
        from: params?.from || undefined,
        to: params?.to || undefined,
        search: params?.search || undefined,
        role: params?.role || undefined,
        status: params?.status || undefined,
        sortBy: params?.sortBy || "createdAt",
        sortDirection: params?.sortDirection || "desc",
        pageIndex: params?.pageIndex ?? 0,
        pageSize: params?.pageSize ?? 10,
    };
}

export async function getAllUsers(
    params?: GetUsersParams
): Promise<User[]> {
    const response = await api.get<User[]>("/user", {
        params: buildParams(params),
    });

    return response.data;
}

export async function updateUserApproval(
    userId: string,
    accepted: boolean
): Promise<UserApprovalResponse> {
    const response =
        await api.post<UserApprovalResponse>(`/user/${userId}/approval`, {
            accepted,
        });

    return response.data;
}

export async function deleteUser(userId: string): Promise<void> {
    await api.delete(`/user/${userId}`);
}