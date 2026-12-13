import { apiRequest, API_ENDPOINTS, getEndpoint } from "./api.js";

export function getMyProfile() {
  return apiRequest(API_ENDPOINTS.profile.me);
}

export function updateMyProfile(profile) {
  return apiRequest(API_ENDPOINTS.profile.me, { method: "PUT", body: profile });
}

export function getStudents(filters = {}) {
  const params = new URLSearchParams();
  Object.entries(filters).forEach(([key, value]) => {
    if (value) params.set(key, value);
  });
  const query = params.toString();
  return apiRequest(`${API_ENDPOINTS.students}${query ? `?${query}` : ""}`);
}

export function getStudent(id) {
  return apiRequest(getEndpoint(`${API_ENDPOINTS.students}/{id}`, id));
}
