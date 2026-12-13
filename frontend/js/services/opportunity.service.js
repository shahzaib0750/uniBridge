import { apiRequest, API_ENDPOINTS } from "./api.js";

export function getOpportunities(filters = {}) {
  const params = new URLSearchParams();
  Object.entries(filters).forEach(([key, value]) => {
    if (value) params.set(key, value);
  });
  const query = params.toString();
  return apiRequest(`${API_ENDPOINTS.opportunities}${query ? `?${query}` : ""}`);
}

