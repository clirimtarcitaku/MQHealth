import api from "../../../api/axios";
import {
    getApiError,
    getMessageFromPayload,
    isFailedApiResult,
    unwrapApiList,
    unwrapApiResponse,
} from "../../../api/apiResponse";
import type {
    CreateHospitalRequest,
    GetHospitalsParams,
    HospitalDetail,
    HospitalList,
    HospitalLookupResponse,
    MutationResponse,
    UpdateHospitalRequest,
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

function hospitalBaseUrl() {
    return "/hospitals";
}

function failedMutation<TData>(
    payload: unknown,
    fallbackMessage: string
): MutationResponse<TData> {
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

export async function getHospitals(
    params?: GetHospitalsParams
): Promise<HospitalList[]> {
    const response = await api.get<unknown>(hospitalBaseUrl(), {
        params: buildHospitalParams(params),
    });

    return unwrapApiList<HospitalList>(response.data);
}

export async function getHospitalById(
    hospitalId: string
): Promise<HospitalDetail> {
    const response = await api.get<unknown>(
        `${hospitalBaseUrl()}/${hospitalId}`
    );

    return unwrapApiResponse<HospitalDetail>(response.data);
}

export async function getHospitalLookups(
    search?: string,
    pageIndex: number = 0,
    pageSize: number = 20
): Promise<HospitalLookupResponse> {
    const params = new URLSearchParams();

    if (search) {
        params.append("search", search);
    }

    params.append("pageIndex", pageIndex.toString());
    params.append("pageSize", pageSize.toString());

    const queryString = params.toString();
    const url = `${hospitalBaseUrl()}/lookup?${queryString}`;

    const response = await api.get<unknown>(url);

    return unwrapApiResponse<HospitalLookupResponse>(response.data);
}

export async function createHospital(
    request: CreateHospitalRequest
): Promise<MutationResponse<HospitalDetail>> {
    try {
        const response = await api.post<unknown>(
            hospitalBaseUrl(),
            request
        );

        if (isFailedApiResult(response.data)) {
            return failedMutation<HospitalDetail>(
                response.data,
                "Hospital could not be created."
            );
        }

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
            `${hospitalBaseUrl()}/${hospitalId}`,
            request
        );

        if (isFailedApiResult(response.data)) {
            return failedMutation<HospitalDetail>(
                response.data,
                "Hospital could not be updated."
            );
        }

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
        const response = await api.delete<unknown>(
            `${hospitalBaseUrl()}/${hospitalId}`
        );

        if (isFailedApiResult(response.data)) {
            return failedMutation<boolean>(
                response.data,
                "Hospital could not be deleted."
            );
        }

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