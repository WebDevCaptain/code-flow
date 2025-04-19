import axios, { AxiosError } from "axios";

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL,
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem("access_token");
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Handle 401 responses globally
api.interceptors.response.use(
  (response) => response,
  (error: AxiosError) => {
    const { response, config } = error;
    if (response && response.status === 401 && !config.url.includes("login")) {
      alert("Session expired. Please log in again.");
      // Clear auth data
      localStorage.removeItem("access_token");
      localStorage.removeItem("userId");
      // Force reload to trigger login redirect logic
      window.location.reload();
    }
    return Promise.reject(error);
  },
);

export default api;
