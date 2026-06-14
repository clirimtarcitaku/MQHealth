import api from "../../../api/axios";
import {
    getApiError,
    getMessageFromPayload,
    isFailedApiResult,
    unwrapApiList,
    unwrapApiResponse,
} from "../../../api/apiResponse";
import type {
    CreateRoomRequest,
    GetRoomsParams,
    Room,
    RoomMutationResponse,
    UpdateRoomRequest,
} from "../types/room.types";

function appendParam(
    searchParams: URLSearchParams,
    key: string,
    value?: string | number | boolean | null
) {
    if (value === undefined || value === null || value === "") {
        return;
    }

    searchParams.append(key, String(value));
}

function buildRoomParams(params?: GetRoomsParams): URLSearchParams {
    const searchParams = new URLSearchParams();

    appendParam(searchParams, "search", params?.search);
    appendParam(searchParams, "department", params?.department);
    appendParam(searchParams, "isActive", params?.isActive);
    appendParam(searchParams, "isOccupied", params?.isOccupied);
    appendParam(searchParams, "sortBy", params?.sortBy ?? "roomNumber");
    appendParam(searchParams, "sortDirection", params?.sortDirection ?? "asc");
    appendParam(searchParams, "pageIndex", params?.pageIndex ?? 0);
    appendParam(searchParams, "pageSize", params?.pageSize ?? 20);

    return searchParams;
}

function roomBaseUrl(hospitalId: string) {
    return `/hospitals/${hospitalId}/rooms`;
}

function failedMutation<TData>(
    payload: unknown,
    fallbackMessage: string
): RoomMutationResponse<TData> {
    if (isFailedApiResult(payload)) {
        return {
            success: false,
            message: getMessageFromPayload(payload, fallbackMessage),
            code: payload.statusCode,
            errors: payload.error?.errors ?? [],
        };
    }

    return {
        success: false,
        message: fallbackMessage,
    };
}

export async function getRooms(
    hospitalId: string,
    params?: GetRoomsParams
): Promise<Room[]> {
    const response = await api.get<unknown>(
        roomBaseUrl(hospitalId),
        {
            params: buildRoomParams(params),
        }
    );

    return unwrapApiList<Room>(response.data);
}

export async function getRoomById(
    hospitalId: string,
    roomId: string
): Promise<Room> {
    const response = await api.get<unknown>(
        `${roomBaseUrl(hospitalId)}/${roomId}`
    );

    return unwrapApiResponse<Room>(response.data);
}

export async function createRoom(
    hospitalId: string,
    request: CreateRoomRequest
): Promise<RoomMutationResponse<Room>> {
    try {
        const response = await api.post<unknown>(
            roomBaseUrl(hospitalId),
            request
        );

        if (isFailedApiResult(response.data)) {
            return failedMutation<Room>(
                response.data,
                "Room could not be created."
            );
        }

        return {
            success: true,
            message: "Room created successfully.",
            data: unwrapApiResponse<Room>(response.data),
        };
    } catch (error) {
        const apiError = getApiError(error);

        return {
            success: false,
            message: apiError.message,
            code: apiError.code,
            errors: apiError.errors,
        };
    }
}

export async function updateRoom(
    hospitalId: string,
    roomId: string,
    request: UpdateRoomRequest
): Promise<RoomMutationResponse<Room>> {
    try {
        const response = await api.put<unknown>(
            `${roomBaseUrl(hospitalId)}/${roomId}`,
            request
        );

        if (isFailedApiResult(response.data)) {
            return failedMutation<Room>(
                response.data,
                "Room could not be updated."
            );
        }

        return {
            success: true,
            message: "Room updated successfully.",
            data: unwrapApiResponse<Room>(response.data),
        };
    } catch (error) {
        const apiError = getApiError(error);

        return {
            success: false,
            message: apiError.message,
            code: apiError.code,
            errors: apiError.errors,
        };
    }
}

export async function deleteRoom(
    hospitalId: string,
    roomId: string
): Promise<RoomMutationResponse<boolean>> {
    try {
        const response = await api.delete<unknown>(
            `${roomBaseUrl(hospitalId)}/${roomId}`
        );

        if (isFailedApiResult(response.data)) {
            return failedMutation<boolean>(
                response.data,
                "Room could not be deleted."
            );
        }

        return {
            success: true,
            message: getMessageFromPayload(
                response.data,
                "Room deleted successfully."
            ),
            data: true,
        };
    } catch (error) {
        const apiError = getApiError(error);

        return {
            success: false,
            message: apiError.message,
            code: apiError.code,
            errors: apiError.errors,
        };
    }
}