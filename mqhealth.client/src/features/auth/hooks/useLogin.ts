import { login } from "../services/authService";
import { useAuthStore } from "../store/authStore";

export const useLogin = () => {
    const setAuth =
        useAuthStore((state) => state.setAuth);

    const execute = async (
        email: string,
        password: string
    ) => {
        const response =
            await login({ email, password });

        if (response.success && response.token) {
            setAuth(
                response.token,
                response.role ?? ""
            );
        }

        return response;
    };

    return { execute };
};