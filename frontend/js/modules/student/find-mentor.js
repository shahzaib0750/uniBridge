import { requireRole } from "../../services/auth.service.js";
import { getStudents } from "../../services/student.service.js";
import { createMentorshipRequest } from "../../services/mentorship.service.js";
import { createLoader } from "../../components/loader.js";
import { createErrorState, createEmptyState } from "../../components/states.js";
import { createElement, replaceChildren } from "../../utils/dom.js";
import { showToast } from "../../components/toast.js";

if (requireRole(["student"], "/pages/auth/login.html")) {
  const list = document.querySelector("#mentor-list");
  const load = async () => {
    replaceChildren(list, createLoader());
    try {
      const result = await getStudents({ search: document.querySelector("#mentor-search")?.value });
      const students = Array.isArray(result) ? result : result.items || result.data || [];
      const mentors = students.filter((student) => student.isSenior === true);
      if (!mentors.length) {
        replaceChildren(list, createEmptyState("No senior students are currently available."));
        return;
      }
      const cards = mentors.map((mentor) => {
        const card = createElement("article", "card student-card");
        const body = createElement("div", "card__body");
        body.append(
          createElement("h2", "", mentor.fullName || mentor.name || "Senior student"),
          createElement("p", "student-card__meta", `${mentor.department || "Department unavailable"} · Semester ${mentor.semester || "-"}`)
        );
        const actions = createElement("div", "admin-actions");
        const profile = createElement("a", "button button--secondary", "View profile");
        profile.href = `/pages/student/student-details.html?id=${encodeURIComponent(mentor.id)}`;
        const request = createElement("button", "button button--primary", "Request mentorship");
        request.type = "button";
        request.addEventListener("click", async () => {
          request.disabled = true;
          try {
            await createMentorshipRequest(mentor.id);
            showToast("Mentorship request sent.", "success");
            request.textContent = "Request sent";
          } catch (error) {
            request.disabled = false;
            showToast(error.message, "error");
          }
        });
        actions.append(profile, request);
        body.append(actions);
        card.append(body);
        return card;
      });
      replaceChildren(list, ...cards);
    } catch (error) {
      replaceChildren(list, createErrorState(error.message, "Try again", load));
    }
  };
  document.querySelector("#mentor-search")?.addEventListener("input", load);
  if (list) load();
}
