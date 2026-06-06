import api from "../../../api/axios";
import type { GetUsersParams, User } from "../types/user.types";

function buildParams(params?: GetUsersParams) {
    return {
        from: params?.from,
        to: params?.to,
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

export async function getPendingUsers(
    params?: GetUsersParams
): Promise<User[]> {
    const response = await api.get<User[]>("/user/pending", {
        params: buildParams(params),
    });

    return response.data;
}

export async function deleteUser(userId: string): Promise<void> {
    await api.delete(`/user/${userId}`);
}