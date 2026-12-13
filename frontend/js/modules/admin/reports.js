import { requireRole } from "../../services/auth.service.js";
import { createErrorState } from "../../components/states.js";

if (requireRole(["admin", "administrator"], "/pages/auth/login.html")) {
  const content = document.querySelector("#reports-state");
  if (content) {
    content.replaceChildren(createErrorState(
      "Reports are unavailable because the backend does not currently provide a reports endpoint."
    ));
  }
}
