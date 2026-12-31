
import axios from "axios";

const api = axios.create({
    baseURL: import.meta.env.VITE_API_URL || "http://localhost:5000/api"
});

// Automatically attach JWT token to every API request
api.interceptors.request.use((config) => {
    const token = localStorage.getItem("deviceTrackerToken");

    if (token) {
        config.headers.Authorization = `Bearer ${token}`;
    }

    return config;
});

// Handle expired or invalid authentication
api.interceptors.response.use(
    (response) => response,
    (error) => {
        if (error.response?.status === 401) {
            localStorage.removeItem("deviceTrackerToken");
            localStorage.removeItem("deviceTrackerUser");

            window.dispatchEvent(
                new Event("deviceTrackerUnauthorized")
            );
        }

        return Promise.reject(error);
    }
);

export default api;
