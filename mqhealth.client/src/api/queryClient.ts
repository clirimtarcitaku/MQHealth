import { QueryClient } from "@tanstack/react-query";
import { ApiRequestError } from "./request";

export const queryClient = new QueryClient({
    defaultOptions: {
        queries: {
            staleTime: 30_000,
            // 4xx answers will not change on retry.
            retry: (failureCount, error) =>
                !(error instanceof ApiRequestError && error.code >= 400 && error.code < 500) &&
                failureCount < 2,
        },
    },
});
