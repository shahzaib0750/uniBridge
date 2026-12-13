import { requireRole, getSavedUser } from "../../services/auth.service.js";
import { getMyProfile } from "../../services/student.service.js";
import { getMentorshipRequests } from "../../services/mentorship.service.js";
import { apiRequest, API_ENDPOINTS } from "../../services/api.js";
import { createLoader } from "../../components/loader.js";
import { createErrorState } from "../../components/states.js";
import { replaceChildren } from "../../utils/dom.js";

if (requireRole(["student"], "/pages/auth/login.html")) {
  const user = getSavedUser();
  document.querySelector("#welcome-name").textContent = user?.fullName || "Student";

  const load = async () => {
    const containers = ["profile-summary", "upcoming-events", "latest-opportunities", "mentorship-requests", "recent-discussions"];
    containers.forEach((id) => replaceChildren(document.querySelector(`#${id}`), createLoader()));

    const requests = [
      getMyProfile().catch((error) => ({ error })),
      apiRequest(API_ENDPOINTS.events).catch((error) => ({ error })),
      apiRequest(API_ENDPOINTS.opportunities).catch((error) => ({ error })),
      getMentorshipRequests().catch((error) => ({ error })),
      apiRequest(API_ENDPOINTS.forumPosts).catch((error) => ({ error })),
    ];
    const results = await Promise.all(requests);

    results.forEach((result, index) => {
      const container = document.querySelector(`#${containers[index]}`);
      if (result.error) {
        replaceChildren(container, createErrorState(result.error.message, "Retry", load));
      } else {
        if (index === 0 && result && !Array.isArray(result)) {
          const profile = document.createElement("p");
          profile.textContent = `${result.department || "Department unavailable"} · Semester ${result.semester || "-"}`;
          replaceChildren(container, profile);
          return;
        }
        const items = Array.isArray(result) ? result : result.items || result.data || [];
        if (!items.length) {
          replaceChildren(container, document.createTextNode("No records are available."));
          return;
        }
        replaceChildren(container, ...items.slice(0, 3).map((item) => {
          const p = document.createElement("p");
          p.textContent = item.title || item.name || item.fullName || item.status || "Record";
          return p;
        }));
      }
    });
  };

  load();
}
