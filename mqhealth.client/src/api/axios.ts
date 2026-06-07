import axios from "axios";

export const API_ORIGIN = "https://localhost:7195";

export const publicApi = axios.create({
    baseURL: `${API_ORIGIN}/api`,
});

const api = axios.create({
    baseURL: `${API_ORIGIN}/api`,
});

api.interceptors.request.use((config) => {
    const token = localStorage.getItem("token");

    if (token) {
        config.headers.Authorization = `Bearer ${token}`;
    }

    return config;
});

export default api;