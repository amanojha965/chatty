import axios from "axios";

/** Shared Axios client configured with cookie credentials and request timeout. */
export const axiosInstance = axios.create({
  baseURL: import.meta.env.MODE === "development" ? "http://localhost:5001/api" : "/api",
  withCredentials: true,
  timeout: 15000,
});

let isInterceptorConfigured = false;

export const setupAxiosInterceptors = (onUnauthorized) => {
  if (isInterceptorConfigured) return;
  isInterceptorConfigured = true;

  axiosInstance.interceptors.response.use(
    (response) => response,
    (error) => {
      const requestUrl = error.config?.url || "";
      const isAuthLifecycleEndpoint =
        requestUrl.includes("/auth/login") ||
        requestUrl.includes("/auth/signup") ||
        requestUrl.includes("/auth/check") ||
        requestUrl.includes("/auth/logout");

      if (error.response?.status === 401 && !isAuthLifecycleEndpoint) {
        onUnauthorized?.();
      }

      return Promise.reject(error);
    }
  );
};

/**
 * Extracts a user-friendly error message from an Axios error or fallback string.
 * @param {import("axios").AxiosError | any} error Caught error value.
 * @param {string} [fallback] Default error message when server gives no details.
 * @returns {string} Readable error message for UI display.
 */
export const getApiErrorMessage = (error, fallback = "Something went wrong") => {
  if (error?.code === "ECONNABORTED") {
    return "Request timed out. Please try again.";
  }

  if (!error?.response) {
    if (typeof navigator !== "undefined" && !navigator.onLine) {
      return "You appear to be offline. Please check your internet connection.";
    }
    return "Unable to reach the server. Please try again.";
  }

  if (error.response.status === 429) {
    return (
      error.response?.data?.message ||
      "Too many requests. Please wait a moment and try again."
    );
  }

  if (error.response.status === 413) {
    return error.response?.data?.message || "Uploaded file or payload is too large.";
  }

  if (error.response.status === 503) {
    return error.response?.data?.message || "Service temporarily unavailable. Please try again shortly.";
  }

  return (
    error.response?.data?.message ||
    error.response?.data?.errors?.[0] ||
    error.response?.data?.error ||
    fallback
  );
};
