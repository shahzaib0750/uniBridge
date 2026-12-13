import { apiRequest, API_ENDPOINTS, getEndpoint } from "./api.js";

export function getEvents(filters = {}) {
  const params = new URLSearchParams();
  Object.entries(filters).forEach(([key, value]) => {
    if (value) params.set(key, value);
  });
  const query = params.toString();
  return apiRequest(`${API_ENDPOINTS.events}${query ? `?${query}` : ""}`);
}

export function getEvent(id) {
  return apiRequest(getEndpoint(`${API_ENDPOINTS.events}/{id}`, id));
}
