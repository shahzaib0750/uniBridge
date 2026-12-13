import { requireRole } from "../../services/auth.service.js";
import { createErrorState } from "../../components/states.js";

if (requireRole(["admin"], "/pages/auth/login.html")) {
  const list = document.querySelector("#reported-list");
  list?.replaceChildren(createErrorState(
    "Forum moderation is unavailable because the backend does not currently provide moderation endpoints."
  ));
}
