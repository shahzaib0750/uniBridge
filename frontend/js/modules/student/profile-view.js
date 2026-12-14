import { requireRole } from "../../services/auth.service.js";
import { getMyProfile } from "../../services/student.service.js";
import { demoStudents } from "../../data/demo-data.js";
import { demoNotice, isDemoMode, makeAvatar } from "../../data/demo-utils.js";
import { createLoader } from "../../components/loader.js";
import { createErrorState, createEmptyState } from "../../components/states.js";
import { createElement, replaceChildren } from "../../utils/dom.js";

if (requireRole(["student"], "/pages/auth/login.html")) {
  const content = document.querySelector("#profile-details");

  const load = async () => {
    replaceChildren(content, createLoader());
    let profile;
    let isDemo = false;
    let error = null;
    try {
      if (isDemoMode()) throw new Error("Demo mode is enabled.");
      profile = await getMyProfile();
      if (!profile || !profile.department) throw new Error("No student profile is available yet.");
    } catch (requestError) {
      error = requestError;
      profile = demoStudents[0];
      isDemo = true;
    }
    try {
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
      const avatar = makeAvatar(profile.fullName || profile.name, profile.avatar, "demo-avatar");
      const intro = createElement("div", "demo-person");
      intro.append(avatar, createElement("div", "", profile.bio || ""));
      replaceChildren(content, ...(isDemo ? [demoNotice(true, error)] : []), intro, details);
    } catch (renderError) {
      replaceChildren(content, createErrorState(renderError.message, "Try again", load));
    }
  };

  if (content) load();
}
