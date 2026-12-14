import { requireRole } from "../../services/auth.service.js";
import { getAdminUsers } from "../../services/admin.service.js";
import { demoStudents } from "../../data/demo-data.js";
import { demoNotice, loadRealOrDemo } from "../../data/demo-utils.js";
import { createLoader } from "../../components/loader.js";
import { createErrorState, createEmptyState } from "../../components/states.js";
import { createElement, replaceChildren } from "../../utils/dom.js";

if (requireRole(["admin", "administrator"], "/pages/auth/login.html")) {
  const content = document.querySelector("#admin-user-details");
  const id = new URLSearchParams(window.location.search).get("id");
  const load = async () => {
    replaceChildren(content, createLoader());
    if (!id) {
      replaceChildren(content, createErrorState("A user identifier is required."));
      return;
    }
    const result = await loadRealOrDemo(getAdminUsers, demoStudents.map((student) => ({ ...student, role: "student", status: "active" })));
    try {
      const users = result.items;
      const user = users.find((item) => String(item.id) === id);
      if (!user) {
        replaceChildren(content, createEmptyState("The user is not present in the current user list."));
        return;
      }
      const card = createElement("article", "card");
      const body = createElement("div", "card__body");
      if (result.isDemo) body.append(demoNotice(true, result.error));
      [
        ["Name", user.fullName || user.name],
        ["Email", user.email],
        ["Role", user.role],
        ["Status", user.status],
        ["Department", user.department],
        ["Semester", user.semester],
      ].forEach(([label, value]) => {
        body.append(createElement("h3", "", label), createElement("p", "", String(value ?? "Not provided")));
      });
      card.append(body);
      replaceChildren(content, card);
    } catch (error) {
      replaceChildren(content, createErrorState(error.message, "Try again", load));
    }
  };
  if (content) load();
}
