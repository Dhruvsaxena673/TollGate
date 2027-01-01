import axios from "axios";

// in dev this is empty (the proxy handles it); in production we set VITE_API_URL
export const API_BASE = `${import.meta.env.VITE_API_URL ?? ""}/api/v1`;

export const api = axios.create({ baseURL: API_BASE, withCredentials: true });

let refreshing: Promise<unknown> | null = null;

// if a request fails with 401, try to refresh the login once, then retry it
api.interceptors.response.use(
  (res) => res,
  async (error) => {
    const original = error.config;
    const url: string = original?.url ?? "";
    const skip = url.includes("/users/login") || url.includes("/users/refresh-token");

    if (error.response?.status === 401 && !original._retried && !skip) {
      original._retried = true;
      try {
        refreshing ??= api.post("/users/refresh-token").finally(() => (refreshing = null));
        await refreshing;
        return api(original);
      } catch {
        /* refresh failed: fall through to the original error */
      }
    }
    return Promise.reject(error);
  }
);

export const errorMessage = (e: unknown): string =>
  axios.isAxiosError(e) ? e.response?.data?.message ?? e.message : "Something went wrong";