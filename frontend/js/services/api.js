import { APP_CONFIG } from "../config/config.js";
import {
  getAccessToken,
  getRefreshToken,
  saveAccessToken,
  saveRefreshToken,
  saveUser,
} from "../utils/storage.js";

export const API_ENDPOINTS = Object.freeze({
  health: "/api/v1/health",
  auth: {
    register: "/api/v1/auth/register",
    login: "/api/v1/auth/login",
    logout: "/api/v1/auth/logout",
    me: "/api/v1/auth/me",
    refresh: "/api/v1/auth/refresh",
  },
  profile: { me: "/api/v1/students/me" },
  students: "/api/v1/students",
  mentorshipRequests: "/api/v1/mentorship/requests",
  events: "/api/v1/events",
  opportunities: "/api/v1/opportunities",
  forumPosts: "/api/v1/forum/posts",
  notifications: {
    list: "/api/v1/notifications",
    unreadCount: "/api/v1/notifications/unread-count",
    readAll: "/api/v1/notifications/read-all",
  },
  university: {
    departments: "/api/v1/universities/1/departments",
    societies: "/api/university/societies",
    contacts: "/api/university/contacts",
  },
  admin: {
    dashboard: "/api/admin/dashboard",
    users: "/api/admin/users",
    events: "/api/admin/events",
    opportunities: "/api/admin/opportunities",
  },
});

export class ApiError extends Error {
  constructor(message, status = 0, data = null) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.data = data;
  }
}

const authEndpoints = new Set([
  API_ENDPOINTS.auth.login,
  API_ENDPOINTS.auth.register,
  API_ENDPOINTS.auth.logout,
  API_ENDPOINTS.auth.refresh,
]);

let refreshInProgress;

async function parseResponse(response) {
  const contentType = response.headers.get("content-type") || "";
  if (contentType.includes("application/json")) {
    return response.json();
  }
  const text = await response.text();
  return text ? { message: text } : null;
}

export async function apiRequest(endpoint, options = {}) {
  if (!endpoint.startsWith("/api/") || endpoint.startsWith("//")) {
    throw new ApiError("Invalid UniBridge API path.", 0);
  }

  const { headers = {}, body, ...rest } = options;
  const requestConfig = (token = getAccessToken()) => {
    const requestHeaders = {
      Accept: "application/json",
      ...headers,
    };
    if (token) requestHeaders.Authorization = `Bearer ${token}`;
    if (body !== undefined) requestHeaders["Content-Type"] = "application/json";
    return {
      ...rest,
      credentials: "include",
      headers: requestHeaders,
      ...(body !== undefined ? { body: JSON.stringify(body) } : {}),
    };
  };

  const send = async (token) => {
    try {
      return await fetch(`${APP_CONFIG.apiBaseUrl}${endpoint}`, requestConfig(token));
    } catch (error) {
      throw new ApiError(
        `Unable to connect to the UniBridge API at ${APP_CONFIG.apiBaseUrl}. Check that the backend is running on port 18080.`,
        0,
        error
      );
    }
  };

  let response = await send();
  if (response.status === 401 && !authEndpoints.has(endpoint) && getRefreshToken()) {
    const token = await refreshAccessToken();
    if (token) response = await send(token);
  }

  const payload = await parseResponse(response);
  if (!response.ok) {
    const message = response.status === 404
      ? "This service or record is not available from the backend yet."
      : payload?.message || payload?.error || `Request failed (${response.status}).`;
    throw new ApiError(message, response.status, payload);
  }
  return payload?.success === true && Object.hasOwn(payload, "data")
    ? payload.data
    : payload;
}

async function refreshAccessToken() {
  if (refreshInProgress) return refreshInProgress;
  const refreshToken = getRefreshToken();
  if (!refreshToken) return null;

  refreshInProgress = (async () => {
    try {
      const response = await fetch(`${APP_CONFIG.apiBaseUrl}${API_ENDPOINTS.auth.refresh}`, {
        method: "POST",
        credentials: "include",
        headers: { Accept: "application/json", "Content-Type": "application/json" },
        body: JSON.stringify({ refreshToken }),
      });
      const envelope = await parseResponse(response);
      const result = envelope?.data || envelope;
      if (!response.ok || !result?.accessToken || !result?.refreshToken) {
        throw new ApiError(envelope?.message || "Your session has expired. Please sign in again.", response.status, envelope);
      }
      saveAccessToken(result.accessToken);
      saveRefreshToken(result.refreshToken);
      return result.accessToken;
    } catch (error) {
      saveAccessToken(null);
      saveRefreshToken(null);
      saveUser(null);
      if (error instanceof ApiError) throw error;
      throw new ApiError("Unable to refresh your session. Please sign in again.", 0, error);
    } finally {
      refreshInProgress = null;
    }
  })();

  return refreshInProgress;
}

export function getEndpoint(template, value) {
  return template.replace("{id}", encodeURIComponent(value));
}
