import { apiRequest, API_ENDPOINTS } from "./api.js";

export function getDepartments() {
  return apiRequest(API_ENDPOINTS.university.departments);
}

export function getSocieties() {
  return apiRequest(API_ENDPOINTS.university.societies);
}

export function getContacts() {
  return apiRequest(API_ENDPOINTS.university.contacts);
}
