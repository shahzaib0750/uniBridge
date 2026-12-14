import { requireRole } from "../../services/auth.service.js";
import { getStudent } from "../../services/student.service.js";
import { demoStudents } from "../../data/demo-data.js";
import { demoNotice, loadRealOrDemo, makeAvatar } from "../../data/demo-utils.js";
import { createLoader } from "../../components/loader.js";
import { createErrorState } from "../../components/states.js";
import { createElement, replaceChildren } from "../../utils/dom.js";

if (requireRole(["student"], "/pages/auth/login.html")) {
  const content = document.querySelector("#student-details");
  const id = new URLSearchParams(window.location.search).get("id");
  const load = async () => {
    replaceChildren(content, createLoader());
    if (!id) {
      replaceChildren(content, createErrorState("A student identifier is required."));
      return;
    }
    const demoStudent = demoStudents.find((item) => String(item.id) === id);
    const result = await loadRealOrDemo(async () => {
      const response = await getStudent(id);
      return [response.student || response];
    }, demoStudent ? [demoStudent] : []);
    try {
      const student = result.items.find((item) => String(item.id) === id) || result.items[0];
      if (!student) {
        replaceChildren(content, createErrorState(result.error?.message || "Student profile was not found."));
        return;
      }
      const section = createElement("section", "card");
      const body = createElement("div", "card__body");
      body.append(
        ...(result.isDemo ? [demoNotice(true, result.error)] : []),
        makeAvatar(student.fullName || student.name, student.avatar),
        createElement("h2", "", student.fullName || student.name || "Student"),
        createElement("p", "", `${student.department || "Department unavailable"} · Semester ${student.semester || "-"}`),
        createElement("p", "demo-social-card__copy", student.bio || ""),
        createElement("h3", "", "Interests"),
        createElement("p", "", (student.interests || []).join(", ") || "Not provided"),
        createElement("h3", "", "Skills"),
        createElement("p", "", (student.skills || []).join(", ") || "Not provided")
      );
      section.append(body);
      replaceChildren(content, section);
    } catch (error) {
      replaceChildren(content, createErrorState(error.message, "Try again", load));
    }
  };
  if (content) load();
}
