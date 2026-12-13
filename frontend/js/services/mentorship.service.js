import { apiRequest, API_ENDPOINTS, getEndpoint } from "./api.js";

export function getMentorshipRequests() {
  return apiRequest(API_ENDPOINTS.mentorshipRequests);
}

export function createMentorshipRequest(studentId) {
  return apiRequest(API_ENDPOINTS.mentorshipRequests, {
    method: "POST",
    body: { studentId },
  });
}

export function updateMentorshipRequest(id, status) {
  return apiRequest(getEndpoint(`${API_ENDPOINTS.mentorshipRequests}/{id}`, id), {
    method: "PATCH",
    body: { status },
  });
}
