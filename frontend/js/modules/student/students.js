import { requireRole } from "../../services/auth.service.js";
import { getStudents } from "../../services/student.service.js";
import { demoStudents } from "../../data/demo-data.js";
import { demoNotice, loadRealOrDemo, makeAvatar, readDemoState, writeDemoState } from "../../data/demo-utils.js";
import { showToast } from "../../components/toast.js";
import { createLoader } from "../../components/loader.js";
import { createErrorState, createEmptyState } from "../../components/states.js";
import { replaceChildren, createElement } from "../../utils/dom.js";

if (requireRole(["student"], "/pages/auth/login.html")) {
  const list = document.querySelector("#student-list");
  const departmentParam = new URLSearchParams(window.location.search).get("department") || "";
  const departmentInput = document.querySelector("#department-filter");
  if (departmentInput && departmentParam) departmentInput.value = departmentParam;

  const load = async () => {
    replaceChildren(list, createLoader());
    const result = await loadRealOrDemo(() => getStudents({
        search: document.querySelector("#student-search").value,
        department: document.querySelector("#department-filter").value,
        semester: document.querySelector("#semester-filter").value,
      }), demoStudents);
    try {
      const params = new URLSearchParams(window.location.search);
      const departmentQuery = (departmentInput.value || params.get("department") || "").trim().toLowerCase();
      const semesterQuery = document.querySelector("#semester-filter").value.trim();
      const searchQuery = document.querySelector("#student-search").value.trim().toLowerCase();
      const students = result.isDemo ? result.items.filter((student) =>
        (!searchQuery || `${student.fullName} ${student.department} ${student.skills.join(" ")} ${student.interests.join(" ")}`.toLowerCase().includes(searchQuery)) &&
        (!departmentQuery || student.department.toLowerCase().includes(departmentQuery)) &&
        (!semesterQuery || String(student.semester) === semesterQuery)
      ) : result.items;
      if (!students.length) {
        replaceChildren(list, createEmptyState("No students match the current filters."));
        return;
      }
      const cards = students.map((student) => {
        const card = createElement("article", "card student-card");
        const body = createElement("div", "card__body");
        const name = student.fullName || student.name || "Student";
        body.append(
          makeAvatar(name, student.avatar, "demo-avatar"),
          createElement("h3", "", student.fullName || student.name || "Student"),
          createElement("p", "student-card__meta", `${student.department || "Department unavailable"} · Semester ${student.semester || "-"}`)
        );
        const detailsLink = createElement("a", "button button--secondary", "View profile");
        detailsLink.href = `./student-details.html?id=${encodeURIComponent(student.id)}`;
        const tags = createElement("div", "tag-list");
        (student.skills || []).slice(0, 3).forEach((tag) => tags.append(createElement("span", "tag", String(tag))));
        body.append(tags, createElement("p", "demo-muted", student.bio || ""));
        const actions = createElement("div", "demo-actions");
        actions.append(detailsLink);
        if (result.isDemo) {
          const connected = readDemoState("connections", []);
          const isConnected = connected.includes(student.id);
          const connect = createElement("button", `button ${isConnected ? "button--secondary" : "button--primary"}`, isConnected ? "Connected (demo)" : "Connect (demo)");
          connect.type = "button";
          connect.addEventListener("click", () => {
            const next = readDemoState("connections", []);
            const updated = next.includes(student.id) ? next.filter((id) => id !== student.id) : [...next, student.id];
            writeDemoState("connections", updated);
            connect.textContent = updated.includes(student.id) ? "Connected (demo)" : "Connect (demo)";
            showToast(updated.includes(student.id) ? "Demo connection saved in this browser." : "Demo connection removed.", "success");
          });
          actions.append(connect);
        }
        body.append(actions);
        card.append(body);
        return card;
      });
      replaceChildren(list, ...(result.isDemo ? [demoNotice(true, result.error)] : []), ...cards);
    } catch (error) {
      replaceChildren(list, createErrorState(error.message, "Try again", load));
    }
  };

  document.querySelector("#student-search")?.addEventListener("input", load);
  document.querySelector("#department-filter")?.addEventListener("change", load);
  document.querySelector("#semester-filter")?.addEventListener("change", load);
  load();
}
