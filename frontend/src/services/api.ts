import axios, { AxiosError } from "axios";

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || "http://localhost:8000/api/v1";

export const TOKEN_STORAGE_KEY = "focusflow_access_token";
export const REFRESH_STORAGE_KEY = "focusflow_refresh_token";

export const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    "Content-Type": "application/json",
  },
  timeout: 15000,
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem(TOKEN_STORAGE_KEY);
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

interface ApiErrorBody {
  error?: {
    code?: string;
    message?: string;
    details?: Array<{ field: string; message: string }>;
  };
  detail?: string;
}

export function extractApiError(error: unknown, fallback = "Something went wrong. Please try again."): string {
  if (axios.isAxiosError(error)) {
    const axiosErr = error as AxiosError<ApiErrorBody>;
    const body = axiosErr.response?.data;
    if (body?.error?.message) return body.error.message;
    if (typeof body?.detail === "string") return body.detail;
    if (axiosErr.code === "ERR_NETWORK") {
      return "Unable to reach the FocusFlow API. Please verify the backend server is running on port 8000.";
    }
  }
  return fallback;
}
