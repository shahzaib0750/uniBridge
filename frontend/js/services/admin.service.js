import { apiRequest, API_ENDPOINTS, getEndpoint } from "./api.js";

export function getAdminDashboard() {
  return apiRequest(API_ENDPOINTS.admin.dashboard);
}

export function getAdminUsers() {
  return apiRequest(API_ENDPOINTS.admin.users);
}

export function updateAdminUser(id, changes) {
  return apiRequest(getEndpoint(`${API_ENDPOINTS.admin.users}/{id}`, id), {
    method: "PATCH",
    body: changes,
  });
}

export function getAdminEvents() {
  return apiRequest(API_ENDPOINTS.events);
}

export function createAdminEvent(event) {
  return apiRequest(API_ENDPOINTS.admin.events, { method: "POST", body: event });
}

export function updateAdminEvent(id, event) {
  return apiRequest(getEndpoint(`${API_ENDPOINTS.admin.events}/{id}`, id), {
    method: "PUT",
    body: event,
  });
}

export function deleteAdminEvent(id) {
  return apiRequest(getEndpoint(`${API_ENDPOINTS.admin.events}/{id}`, id), {
    method: "DELETE",
  });
}

export function getAdminOpportunities() {
  return apiRequest(API_ENDPOINTS.opportunities);
}

export function createAdminOpportunity(opportunity) {
  return apiRequest(API_ENDPOINTS.admin.opportunities, { method: "POST", body: opportunity });
}

export function updateAdminOpportunity(id, opportunity) {
  return apiRequest(getEndpoint(`${API_ENDPOINTS.admin.opportunities}/{id}`, id), {
    method: "PUT",
    body: opportunity,
  });
}

