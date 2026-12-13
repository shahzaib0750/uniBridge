import { requireRole } from "../../services/auth.service.js";
import { getStudents } from "../../services/student.service.js";
import { createLoader } from "../../components/loader.js";
import { createErrorState, createEmptyState } from "../../components/states.js";
import { replaceChildren, createElement } from "../../utils/dom.js";

if (requireRole(["student"], "/pages/auth/login.html")) {
  const list = document.querySelector("#student-list");

  const load = async () => {
    replaceChildren(list, createLoader());
    try {
      const result = await getStudents({
        search: document.querySelector("#student-search").value,
        department: document.querySelector("#department-filter").value,
        semester: document.querySelector("#semester-filter").value,
      });
      const students = Array.isArray(result) ? result : result.items || result.data || [];
      if (!students.length) {
        replaceChildren(list, createEmptyState("No students match the current filters."));
        return;
      }
      const cards = students.map((student) => {
        const card = createElement("article", "card student-card");
        const body = createElement("div", "card__body");
        const avatarText = (student.fullName || student.name || "Student").slice(0, 2).toUpperCase();
        body.append(
          createElement("div", "student-card__avatar", avatarText),
          createElement("h3", "", student.fullName || student.name || "Student"),
          createElement("p", "student-card__meta", `${student.department || "Department unavailable"} · Semester ${student.semester || "-"}`)
        );
        const detailsLink = createElement("a", "button button--secondary", "View profile");
        detailsLink.href = `./student-details.html?id=${encodeURIComponent(student.id)}`;
        body.append(detailsLink);
        const tags = createElement("div", "tag-list");
        (student.interests || student.skills || []).slice(0, 4).forEach((tag) => tags.append(createElement("span", "tag", String(tag))));
        body.append(tags);
        card.append(body);
        return card;
      });
      replaceChildren(list, ...cards);
    } catch (error) {
      replaceChildren(list, createErrorState(error.message, "Try again", load));
    }
  };

  document.querySelector("#student-search")?.addEventListener("input", load);
  document.querySelector("#department-filter")?.addEventListener("change", load);
  document.querySelector("#semester-filter")?.addEventListener("change", load);
  load();
}
