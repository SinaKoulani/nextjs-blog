import Axios, { isAxiosError, type AxiosRequestConfig } from "axios";
import {
  clearToken,
  extractToken,
  getToken,
  markSessionExpired,
  setToken,
} from "@/api/auth.token";

declare module "axios" {
  interface AxiosRequestConfig {
    authRetry?: boolean;
  }
}

const AUTH_PATHS_THAT_SKIP_REFRESH = [
  "/auth/login",
  "/auth/register",
  "/auth/refresh",
  "/auth/logout",
  "/auth/change-password",
];

const PUBLIC_AUTH_PATHS = ["/auth/login", "/auth/register", "/auth/refresh"];

let refreshPromise: Promise<string | null> | null = null;

export const AXIOS_INSTANCE = Axios.create({
  baseURL: process.env.NEXT_PUBLIC_API_URL,
});

const REFRESH_INSTANCE = Axios.create({
  baseURL: process.env.NEXT_PUBLIC_API_URL,
});

AXIOS_INSTANCE.interceptors.request.use((config) => {
  const url = config.url ?? "";
  if (PUBLIC_AUTH_PATHS.some((path) => url.includes(path))) {
    return config;
  }

  const token = getToken();
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }

  return config;
});

AXIOS_INSTANCE.interceptors.response.use(
  (response) => response,
  async (error: unknown) => {
    if (!isAxiosError(error) || error.response?.status !== 401) {
      return Promise.reject(error);
    }

    const config = error.config;
    const url = config?.url ?? "";
    const token = getToken();

    if (
      !config ||
      !token ||
      AUTH_PATHS_THAT_SKIP_REFRESH.some((path) => url.includes(path))
    ) {
      return Promise.reject(error);
    }

    if (config.authRetry) {
      markSessionExpired();
      clearToken();
      return Promise.reject(error);
    }

    config.authRetry = true;

    if (!refreshPromise) {
      refreshPromise = REFRESH_INSTANCE.post<unknown>(
        "/auth/refresh",
        undefined,
        { withCredentials: true },
      )
        .then(({ data }) => extractToken(data))
        .finally(() => {
          refreshPromise = null;
        });
    }

    let refreshedToken: string | null;
    try {
      refreshedToken = await refreshPromise;
    } catch (refreshError) {
      markSessionExpired();
      clearToken();
      return Promise.reject(refreshError);
    }

    if (!refreshedToken) {
      markSessionExpired();
      clearToken();
      return Promise.reject(error);
    }

    /**
     * this is for the refresh token
     * it sets new token before check the last token
     */
    setToken(refreshedToken);

    config.headers.Authorization = `Bearer ${refreshedToken}`;
    return AXIOS_INSTANCE.request(config);
  },
);

export const customInstance = <T>(config: AxiosRequestConfig): Promise<T> => {
  const needsCredentials = ["/auth/login", "/auth/refresh"].some((path) =>
    config.url?.includes(path),
  );

  return AXIOS_INSTANCE({
    ...config,
    withCredentials: config.withCredentials ?? needsCredentials,
  }).then(({ data }) => data);
};
