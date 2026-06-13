import api from "../../../api/axios";
import {
    getApiError,
    getMessageFromPayload,
    unwrapApiList,
    unwrapApiResponse,
} from "../../../api/apiResponse";
import type {
    CreateHospitalRequest,
    CreateRoomRequest,
    GetHospitalsParams,
    GetRoomsParams,
    HospitalDetail,
    HospitalList,
    MutationResponse,
    Room,
    UpdateHospitalRequest,
    UpdateRoomRequest,
} from "../types/hospital.types";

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

function buildHospitalParams(
    params?: GetHospitalsParams
): URLSearchParams {
    const searchParams = new URLSearchParams();

    appendParam(searchParams, "search", params?.search);
    appendParam(searchParams, "city", params?.city);
    appendParam(searchParams, "country", params?.country);
    appendParam(searchParams, "isActive", params?.isActive);
    appendParam(searchParams, "sortBy", params?.sortBy ?? "name");
    appendParam(searchParams, "sortDirection", params?.sortDirection ?? "asc");
    appendParam(searchParams, "pageIndex", params?.pageIndex ?? 0);
    appendParam(searchParams, "pageSize", params?.pageSize ?? 20);

    return searchParams;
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
    return `/hospitals/${hospitalId}/room`;
}

export async function getHospitals(
    params?: GetHospitalsParams
): Promise<HospitalList[]> {
    const response = await api.get<unknown>("/hospital", {
        params: buildHospitalParams(params),
    });

    return unwrapApiList<HospitalList>(response.data);
}

export async function getHospitalById(
    hospitalId: string
): Promise<HospitalDetail> {
    const response = await api.get<unknown>(`/hospital/${hospitalId}`);

    return unwrapApiResponse<HospitalDetail>(response.data);
}

export async function createHospital(
    request: CreateHospitalRequest
): Promise<MutationResponse<HospitalDetail>> {
    try {
        const response = await api.post<unknown>("/hospital", request);

        return {
            success: true,
            message: "Hospital created successfully.",
            data: unwrapApiResponse<HospitalDetail>(response.data),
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

export async function updateHospital(
    hospitalId: string,
    request: UpdateHospitalRequest
): Promise<MutationResponse<HospitalDetail>> {
    try {
        const response = await api.put<unknown>(
            `/hospital/${hospitalId}`,
            request
        );

        return {
            success: true,
            message: "Hospital updated successfully.",
            data: unwrapApiResponse<HospitalDetail>(response.data),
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

export async function deleteHospital(
    hospitalId: string
): Promise<MutationResponse<boolean>> {
    try {
        const response = await api.delete<unknown>(`/hospital/${hospitalId}`);

        return {
            success: true,
            message: getMessageFromPayload(
                response.data,
                "Hospital deleted or deactivated successfully."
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

export async function getRooms(
    hospitalId: string,
    params?: GetRoomsParams
): Promise<Room[]> {
    const response = await api.get<unknown>(roomBaseUrl(hospitalId), {
        params: buildRoomParams(params),
    });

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
): Promise<MutationResponse<Room>> {
    try {
        const response = await api.post<unknown>(
            roomBaseUrl(hospitalId),
            request
        );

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
): Promise<MutationResponse<Room>> {
    try {
        const response = await api.put<unknown>(
            `${roomBaseUrl(hospitalId)}/${roomId}`,
            request
        );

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
): Promise<MutationResponse<boolean>> {
    try {
        const response = await api.delete<unknown>(
            `${roomBaseUrl(hospitalId)}/${roomId}`
        );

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