
import axios from "axios";
import env from "../config/env";

const api = axios.create({
  baseURL: env.API_BASE_URL,
  timeout: 30000,
  headers: {
    "Content-Type": "application/json",
  },
});

const getAccessToken = () =>
  sessionStorage.getItem("accessToken");

const getRefreshToken = () =>
  sessionStorage.getItem("refreshToken");

const clearSession = () => {
  sessionStorage.removeItem("accessToken");
  sessionStorage.removeItem("refreshToken");
  sessionStorage.removeItem("authUser");
};

api.interceptors.request.use((config) => {
  const token = getAccessToken();

  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }

  return config;
});

let refreshPromise = null;

api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config;

    if (
      error.response?.status !== 401 ||
      !originalRequest ||
      originalRequest._retry ||
      originalRequest.url?.includes("/auth/login") ||
      originalRequest.url?.includes("/auth/refresh") ||
      originalRequest.url?.includes("/auth/logout")
    ) {
      return Promise.reject(error);
    }

    const refreshToken = getRefreshToken();

    if (!refreshToken) {
      clearSession();
      return Promise.reject(error);
    }

    originalRequest._retry = true;

    try {
      if (!refreshPromise) {
        refreshPromise = axios
          .post(`${env.API_BASE_URL}/auth/refresh`, {
            refreshToken,
          })
          .then((response) => {
            const data = response.data.data;

            sessionStorage.setItem(
              "accessToken",
              data.accessToken
            );

            sessionStorage.setItem(
              "refreshToken",
              data.refreshToken
            );

            return data.accessToken;
          })
          .finally(() => {
            refreshPromise = null;
          });
      }

      const newAccessToken = await refreshPromise;

      originalRequest.headers.Authorization =
        `Bearer ${newAccessToken}`;

      return api(originalRequest);
    } catch (refreshError) {
      clearSession();
      window.location.replace("/login");

      return Promise.reject(refreshError);
    }
  }
);

export const clearAuthSession = clearSession;

export default api;
