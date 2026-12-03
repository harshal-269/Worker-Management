import axios, {
  type InternalAxiosRequestConfig,
} from "axios";

interface AuthResponse {
  token?: string;
  role?: string;
  email?: string;
  name?: string;
}

type RetryableRequestConfig = InternalAxiosRequestConfig & {
  _retry?: boolean;
};

// API configuration
const baseURL =
  import.meta.env.VITE_API_BASE_URL ||
  "http://localhost:8080/api";

// Create Axios instance
const api = axios.create({
  baseURL,
  headers: {
    "Content-Type": "application/json",
  },
  withCredentials: true,
});

// Prevent multiple simultaneous refresh requests
let refreshPromise: Promise<string> | null = null;

// Clear expired session
function clearSession(): void {
  sessionStorage.removeItem("token");
  sessionStorage.removeItem("role");
  sessionStorage.removeItem("email");
  sessionStorage.removeItem("name");
}

// Refresh access token
function refreshAccessToken(): Promise<string> {
  if (refreshPromise) {
    return refreshPromise;
  }

  refreshPromise = axios
    .post<AuthResponse>(
      `${baseURL}/auth/refresh`,
      {},
      {
        withCredentials: true,
      },
    )
    .then(({ data }) => {
      if (!data.token) {
        throw new Error(
          "Refresh response did not contain an access token.",
        );
      }

      sessionStorage.setItem("token", data.token);

      if (data.role) {
        sessionStorage.setItem("role", data.role);
      }

      if (data.email) {
        sessionStorage.setItem("email", data.email);
      }

      if (data.name) {
        sessionStorage.setItem("name", data.name);
      }

      return data.token;
    })
    .finally(() => {
      refreshPromise = null;
    });

  return refreshPromise;
}

// Request interceptor
api.interceptors.request.use(
  (config) => {
    const token = sessionStorage.getItem("token");

    if (token) {
      config.headers.set(
        "Authorization",
        `Bearer ${token}`,
      );
    } else {
      config.headers.delete("Authorization");
    }

    // Support image and document uploads
    if (
      typeof FormData !== "undefined" &&
      config.data instanceof FormData
    ) {
      config.headers.delete("Content-Type");
    }

    return config;
  },
  (error) => Promise.reject(error),
);

// Response interceptor
api.interceptors.response.use(
  (response) => response,

  async (error) => {
    const originalRequest =
      error.config as RetryableRequestConfig | undefined;

    if (!originalRequest || originalRequest._retry) {
      return Promise.reject(error);
    }

    const status = error.response?.status;
    const url = originalRequest.url ?? "";

    // Do not refresh authentication endpoints
    if (
      status !== 401 ||
      url.includes("/auth/login") ||
      url.includes("/auth/refresh") ||
      url.includes("/auth/logout") ||
      url.includes("/auth/register")
    ) {
      return Promise.reject(error);
    }

    originalRequest._retry = true;

    const currentToken =
      sessionStorage.getItem("token");

    const previousAuthorization =
      originalRequest.headers.get("Authorization");

    // Reuse token if another request already refreshed it
    if (
      currentToken &&
      previousAuthorization &&
      previousAuthorization !== `Bearer ${currentToken}`
    ) {
      originalRequest.headers.set(
        "Authorization",
        `Bearer ${currentToken}`,
      );

      return api(originalRequest);
    }

    try {
      const newToken = await refreshAccessToken();

      originalRequest.headers.set(
        "Authorization",
        `Bearer ${newToken}`,
      );

      // Retry the failed request
      return api(originalRequest);
    } catch (refreshError) {
      if (axios.isAxiosError(refreshError)) {
        const refreshStatus =
          refreshError.response?.status;

        if (
          refreshStatus === 400 ||
          refreshStatus === 401 ||
          refreshStatus === 403
        ) {
          clearSession();

          if (window.location.pathname !== "/login") {
            window.location.replace("/login");
          }
        }
      }

      return Promise.reject(refreshError);
    }
  },
);

export default api;