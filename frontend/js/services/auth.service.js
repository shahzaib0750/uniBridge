import { apiRequest, API_ENDPOINTS, ApiError } from "./api.js";
import {
  getRefreshToken,
  getSavedUser as getSavedUserFromStorage,
  saveUser,
  saveAccessToken,
  saveRefreshToken,
} from "../utils/storage.js";

export async function login(credentials) {
  const envelope = await apiRequest(API_ENDPOINTS.auth.login, {
    method: "POST",
    body: credentials,
  });
  const result = envelope?.data || envelope;
  const user = result?.user || null;
  const accessToken = result?.accessToken || result?.token;
  if (!user?.role || !accessToken) {
    throw new ApiError("The server returned an incomplete sign-in response.", 0, result);
  }
  saveUser(user);
  saveAccessToken(accessToken);
  saveRefreshToken(result?.refreshToken);
  return { ...result, user };
}

export async function register(profile) {
  const result = await apiRequest(API_ENDPOINTS.auth.register, {
    method: "POST",
    body: profile,
  });
  return result?.data || result;
}

export async function logout() {
  try {
    await apiRequest(API_ENDPOINTS.auth.logout, {
      method: "POST",
      body: { refreshToken: getRefreshToken() },
    });
  } finally {
    saveUser(null);
    saveAccessToken(null);
    saveRefreshToken(null);
  }
}

export async function getCurrentUser() {
  try {
    const result = await apiRequest(API_ENDPOINTS.auth.me);
    const user = result.user || result;
    saveUser(user);
    return user;
  } catch (error) {
    saveUser(null);
    throw error;
  }
}

export function isAuthenticated() {
  return Boolean(getSavedUser());
}

export function getUserRole() {
  const role = String(getSavedUser()?.role || "").toLowerCase();
  return role === "administrator" ? "admin" : role || null;
}

export function getSavedUser() {
  return getSavedUserFromStorage();
}

export function requireRole(roles, redirectPath) {
  if (!isAuthenticated()) {
    window.location.replace("/pages/auth/login.html");
    return false;
  }
  if (!roles.includes(getUserRole())) {
    const role = getUserRole();
    const roleHome = role === "admin"
      ? "/pages/admin/dashboard.html"
      : role === "student"
        ? "/pages/student/dashboard.html"
        : redirectPath;
    window.location.replace(roleHome);
    return false;
  }
  return true;
}
