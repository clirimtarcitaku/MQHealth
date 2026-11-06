import { create } from "zustand";

interface AuthState {
    token: string | null;
    role: string | null;
    mustChangePassword: boolean;

    setAuth: (
        token: string,
        role: string,
        mustChangePassword?: boolean
    ) => void;

    logout: () => void;
}

export const useAuthStore =
    create<AuthState>((set) => ({
        token: null,
        role: null,
        mustChangePassword: false,

        setAuth: (token, role, mustChangePassword = false) => {
            set({ token, role, mustChangePassword });
        },

        logout: () => {
            set({
                token: null,
                role: null,
                mustChangePassword: false,
            });
        },
    }));
