import { apiRequest, API_ENDPOINTS, getEndpoint } from "./api.js";

export function getPosts(filters = {}) {
  const params = new URLSearchParams();
  Object.entries(filters).forEach(([key, value]) => {
    if (value) params.set(key, value);
  });
  const query = params.toString();
  return apiRequest(`${API_ENDPOINTS.forumPosts}${query ? `?${query}` : ""}`);
}

export function createPost(post) {
  return apiRequest(API_ENDPOINTS.forumPosts, { method: "POST", body: post });
}

export function getPostComments(postId) {
  const postEndpoint = getEndpoint(`${API_ENDPOINTS.forumPosts}/{id}`, postId);
  return apiRequest(`${postEndpoint}/comments`);
}

export function createPostComment(postId, comment) {
  const postEndpoint = getEndpoint(`${API_ENDPOINTS.forumPosts}/{id}`, postId);
  return apiRequest(`${postEndpoint}/comments`, { method: "POST", body: comment });
}
