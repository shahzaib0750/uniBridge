import { requireRole } from "../../services/auth.service.js";
import { getMyProfile } from "../../services/student.service.js";
import { createLoader } from "../../components/loader.js";
import { createErrorState, createEmptyState } from "../../components/states.js";
import { createElement, replaceChildren } from "../../utils/dom.js";

if (requireRole(["student"], "/pages/auth/login.html")) {
  const content = document.querySelector("#profile-details");

  const load = async () => {
    replaceChildren(content, createLoader());
    try {
      const profile = await getMyProfile();
      const details = createElement("dl", "profile-details");
      [
        ["Name", profile.fullName || profile.name],
        ["Department", profile.department],
        ["Semester", profile.semester],
        ["Interests", (profile.interests || []).join(", ")],
        ["Skills", (profile.skills || []).join(", ")],
      ].forEach(([label, value]) => {
        details.append(createElement("dt", "", label), createElement("dd", "", String(value || "Not provided")));
      });
      replaceChildren(content, details);
    } catch (error) {
      replaceChildren(content, createErrorState(error.message, "Try again", load));
    }
  };

  if (content) load();
}
