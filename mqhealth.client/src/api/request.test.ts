import { beforeEach, describe, expect, it, vi } from "vitest";

const axiosMock = vi.hoisted(() => ({
    get: vi.fn(),
    post: vi.fn(),
    put: vi.fn(),
    patch: vi.fn(),
    delete: vi.fn(),
}));

vi.mock("./axios", () => ({ default: axiosMock }));

import { ApiRequestError, apiGet, apiPost } from "./request";

describe("api request helpers", () => {
    beforeEach(() => {
        vi.clearAllMocks();
    });

    it("unwraps the value of a successful result", async () => {
        axiosMock.get.mockResolvedValue({
            data: { isSuccess: true, value: { id: 1 }, error: null, statusCode: 200 },
        });

        await expect(apiGet<{ id: number }>("/thing")).resolves.toEqual({ id: 1 });
    });

    it("drops empty parameters and repeats array ones", async () => {
        axiosMock.get.mockResolvedValue({ data: { isSuccess: true, value: [] } });

        await apiGet("/users", { search: "", roles: ["Doctor", "Patient"], pageIndex: 0, from: undefined });

        const params: URLSearchParams = axiosMock.get.mock.calls[0][1].params;
        expect(params.toString()).toBe("roles=Doctor&roles=Patient&pageIndex=0");
    });

    it("throws the first validation message of an HTTP error", async () => {
        axiosMock.post.mockRejectedValue({
            response: {
                status: 422,
                data: {
                    isSuccess: false,
                    statusCode: 422,
                    error: { code: 422, message: "Invalid", errors: ["Email is required."] },
                },
            },
        });

        const error = await apiPost("/user", {}).catch((e: unknown) => e);

        expect(error).toBeInstanceOf(ApiRequestError);
        expect((error as ApiRequestError).code).toBe(422);
        expect((error as ApiRequestError).message).toBe("Email is required.");
    });

    it("throws for a failed result delivered with HTTP 200", async () => {
        axiosMock.get.mockResolvedValue({
            data: { isSuccess: false, statusCode: 404, error: { code: 404, message: "Not found." } },
        });

        await expect(apiGet("/thing")).rejects.toMatchObject({ code: 404, message: "Not found." });
    });
});
