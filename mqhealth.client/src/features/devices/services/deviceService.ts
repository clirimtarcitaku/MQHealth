import api from "../../../api/axios";
import {
    getApiError,
    getMessageFromPayload,
    isFailedApiResult,
    unwrapApiResponse,
} from "../../../api/apiResponse";
import type {
    AssignablePatient,
    CreateDeviceRequest,
    DeviceMutationResponse,
    GetDevicesParams,
    MedicalDeviceDetail,
    PaginatedMedicalDevices,
    UpdateDeviceRequest,
} from "../types/device.types";

function appendParam(
    searchParams: URLSearchParams,
    key: string,
    value?: string | number | boolean | null | (string | number)[]
) {
    if (value === undefined || value === null || value === "") {
        return;
    }

    if (Array.isArray(value)) {
        value.forEach((v) => searchParams.append(key, String(v)));
    } else {
        searchParams.append(key, String(value));
    }
}

function buildDeviceParams(params?: GetDevicesParams): URLSearchParams {
    const searchParams = new URLSearchParams();

    appendParam(searchParams, "search", params?.search);
    appendParam(searchParams, "deviceTypes", params?.deviceTypes);
    appendParam(searchParams, "isActive", params?.isActive);
    appendParam(searchParams, "unassignedOnly", params?.unassignedOnly);
    appendParam(searchParams, "sortBy", params?.sortBy ?? "createdAt");
    appendParam(searchParams, "sortDirection", params?.sortDirection ?? "desc");
    appendParam(searchParams, "pageIndex", params?.pageIndex ?? 0);
    appendParam(searchParams, "pageSize", params?.pageSize ?? 20);

    return searchParams;
}

function deviceBaseUrl(hospitalId: string) {
    return `/hospitals/${hospitalId}/devices`;
}

function failedMutation<TData>(
    payload: unknown,
    fallbackMessage: string
): DeviceMutationResponse<TData> {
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

export async function getDevices(
    hospitalId: string,
    params?: GetDevicesParams
): Promise<PaginatedMedicalDevices> {
    const response = await api.get<unknown>(deviceBaseUrl(hospitalId), {
        params: buildDeviceParams(params),
    });

    return unwrapApiResponse<PaginatedMedicalDevices>(response.data);
}

export async function getDeviceById(
    hospitalId: string,
    deviceId: string
): Promise<MedicalDeviceDetail> {
    const response = await api.get<unknown>(
        `${deviceBaseUrl(hospitalId)}/${deviceId}`
    );

    return unwrapApiResponse<MedicalDeviceDetail>(response.data);
}

export async function createDevice(
    hospitalId: string,
    request: CreateDeviceRequest
): Promise<DeviceMutationResponse<MedicalDeviceDetail>> {
    try {
        const response = await api.post<unknown>(
            deviceBaseUrl(hospitalId),
            request
        );

        if (isFailedApiResult(response.data)) {
            return failedMutation(response.data, "Failed to create device.");
        }

        const data = unwrapApiResponse<MedicalDeviceDetail>(response.data);

        return {
            success: true,
            message: "Device created successfully.",
            data,
        };
    } catch (error) {
        return {
            success: false,
            message: getApiError(error).message ?? "Failed to create device.",
        };
    }
}

export async function updateDevice(
    hospitalId: string,
    deviceId: string,
    request: UpdateDeviceRequest
): Promise<DeviceMutationResponse<MedicalDeviceDetail>> {
    try {
        const response = await api.put<unknown>(
            `${deviceBaseUrl(hospitalId)}/${deviceId}`,
            request
        );

        if (isFailedApiResult(response.data)) {
            return failedMutation(response.data, "Failed to update device.");
        }

        const data = unwrapApiResponse<MedicalDeviceDetail>(response.data);

        return {
            success: true,
            message: "Device updated successfully.",
            data,
        };
    } catch (error) {
        return {
            success: false,
            message: getApiError(error).message ?? "Failed to update device.",
        };
    }
}

export async function activateDevice(
    hospitalId: string,
    deviceId: string
): Promise<DeviceMutationResponse<null>> {
    try {
        const response = await api.patch<unknown>(
            `${deviceBaseUrl(hospitalId)}/${deviceId}/activate`
        );

        if (isFailedApiResult(response.data)) {
            return failedMutation(response.data, "Failed to activate device.");
        }

        return {
            success: true,
            message: "Device activated successfully.",
        };
    } catch (error) {
        return {
            success: false,
            message: getApiError(error).message ?? "Failed to activate device.",
        };
    }
}

export async function deactivateDevice(
    hospitalId: string,
    deviceId: string
): Promise<DeviceMutationResponse<null>> {
    try {
        const response = await api.patch<unknown>(
            `${deviceBaseUrl(hospitalId)}/${deviceId}/deactivate`
        );

        if (isFailedApiResult(response.data)) {
            return failedMutation(
                response.data,
                "Failed to deactivate device."
            );
        }

        return {
            success: true,
            message: "Device deactivated successfully.",
        };
    } catch (error) {
        return {
            success: false,
            message: getApiError(error).message ?? "Failed to deactivate device.",
        };
    }
}

export async function getDevicesByPatientId(
    hospitalId: string,
    patientId: string,
    params?: { sortBy?: string; sortDirection?: "asc" | "desc"; pageIndex?: number; pageSize?: number }
): Promise<PaginatedMedicalDevices> {
    const searchParams = new URLSearchParams();
    appendParam(searchParams, "sortBy", params?.sortBy ?? "createdAt");
    appendParam(searchParams, "sortDirection", params?.sortDirection ?? "desc");
    appendParam(searchParams, "pageIndex", params?.pageIndex ?? 0);
    appendParam(searchParams, "pageSize", params?.pageSize ?? 100);

    const response = await api.get<unknown>(
        `${deviceBaseUrl(hospitalId)}/patient/${patientId}`,
        { params: searchParams }
    );

    return unwrapApiResponse<PaginatedMedicalDevices>(response.data);
}

export async function getAssignablePatients(
    hospitalId: string,
    search?: string
): Promise<AssignablePatient[]> {
    const searchParams = new URLSearchParams();
    appendParam(searchParams, "search", search);

    const response = await api.get<unknown>(
        `${deviceBaseUrl(hospitalId)}/assignable-patients`,
        { params: searchParams }
    );

    return unwrapApiResponse<AssignablePatient[]>(response.data);
}

export async function assignDevicePatient(
    hospitalId: string,
    deviceId: string,
    patientProfileId: string
): Promise<DeviceMutationResponse<null>> {
    try {
        const response = await api.patch<unknown>(
            `${deviceBaseUrl(hospitalId)}/${deviceId}/assign-patient`,
            { patientProfileId }
        );

        if (isFailedApiResult(response.data)) {
            return failedMutation(response.data, "Failed to assign device to patient.");
        }

        return {
            success: true,
            message: "Device assigned to patient successfully.",
        };
    } catch (error) {
        return {
            success: false,
            message: getApiError(error).message ?? "Failed to assign device to patient.",
        };
    }
}

export async function unassignDevicePatient(
    hospitalId: string,
    deviceId: string
): Promise<DeviceMutationResponse<null>> {
    try {
        const response = await api.patch<unknown>(
            `${deviceBaseUrl(hospitalId)}/${deviceId}/unassign-patient`
        );

        if (isFailedApiResult(response.data)) {
            return failedMutation(response.data, "Failed to unassign device from patient.");
        }

        return {
            success: true,
            message: "Device unassigned from patient successfully.",
        };
    } catch (error) {
        return {
            success: false,
            message: getApiError(error).message ?? "Failed to unassign device from patient.",
        };
    }
}

export async function deleteDevice(
    hospitalId: string,
    deviceId: string
): Promise<DeviceMutationResponse<null>> {
    try {
        const response = await api.delete<unknown>(
            `${deviceBaseUrl(hospitalId)}/${deviceId}`
        );

        if (isFailedApiResult(response.data)) {
            return failedMutation(response.data, "Failed to delete device.");
        }

        return {
            success: true,
            message: "Device deleted successfully.",
        };
    } catch (error) {
        return {
            success: false,
            message: getApiError(error).message ?? "Failed to delete device.",
        };
    }
}
