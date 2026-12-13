import { isAuthenticated } from "../../services/auth.service.js";
import { createErrorState } from "../../components/states.js";

const state = document.querySelector("#edit-post-state");
if (state) {
  if (!isAuthenticated()) {
    state.replaceChildren(createErrorState("Sign in to edit a post."));
  } else {
    state.replaceChildren(createErrorState("Post editing is not available yet because the backend has no update-post endpoint."));
  }
}
