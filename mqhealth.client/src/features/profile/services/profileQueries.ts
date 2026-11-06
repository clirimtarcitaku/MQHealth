import { useQuery, useQueryClient } from "@tanstack/react-query";
import { ApiRequestError } from "../../../api/request";
import { getMyProfile } from "./profileService";
import type { Profile } from "../types/profile.types";

const myProfileKey = ["profile", "me"] as const;

export function useMyProfile() {
    return useQuery({
        queryKey: myProfileKey,
        queryFn: async () => {
            const result = await getMyProfile();

            if (!result.success || !result.profile) {
                throw new ApiRequestError({ code: result.code ?? 400, message: result.message });
            }

            return result.profile;
        },
    });
}

/** Puts a profile returned by a save into the cache, so every header updates. */
export function useSetMyProfile() {
    const queryClient = useQueryClient();

    return (profile: Profile) => queryClient.setQueryData(myProfileKey, profile);
}
