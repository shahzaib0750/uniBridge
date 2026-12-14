import { requireRole } from "../../services/auth.service.js";
import { getStudents } from "../../services/student.service.js";
import { createMentorshipRequest } from "../../services/mentorship.service.js";
import { demoMentors, demoMentorshipRequests } from "../../data/demo-data.js";
import { demoNotice, loadRealOrDemo, makeAvatar, readDemoState, writeDemoState } from "../../data/demo-utils.js";
import { createLoader } from "../../components/loader.js";
import { createErrorState, createEmptyState } from "../../components/states.js";
import { createElement, replaceChildren } from "../../utils/dom.js";
import { showToast } from "../../components/toast.js";

if (requireRole(["student"], "/pages/auth/login.html")) {
  const list = document.querySelector("#mentor-list");
  const load = async () => {
    replaceChildren(list, createLoader());
    const result = await loadRealOrDemo(
      () => getStudents({ search: document.querySelector("#mentor-search")?.value }),
      demoMentors
    );
    try {
      const search = document.querySelector("#mentor-search")?.value.trim().toLowerCase() || "";
      const mentors = result.isDemo
        ? result.items.filter((mentor) => `${mentor.fullName} ${mentor.department} ${mentor.expertise.join(" ")} ${mentor.skills.join(" ")}`.toLowerCase().includes(search))
        : result.items.filter((student) => student.isSenior === true);
      if (!mentors.length) {
        replaceChildren(list, createEmptyState("No senior students are currently available."));
        return;
      }
      const cards = mentors.map((mentor) => {
        const card = createElement("article", "card student-card");
        const body = createElement("div", "card__body");
        body.append(createElement("span", "demo-kicker", `${mentor.availability || "Available"} for mentoring`));
        body.append(
          makeAvatar(mentor.fullName || mentor.name, mentor.avatar),
          createElement("h2", "", mentor.fullName || mentor.name || "Senior student"),
          createElement("p", "student-card__meta", `${mentor.department || "Department unavailable"} · ${mentor.academicYear || `Semester ${mentor.semester || "-"}`}`),
          createElement("p", "demo-muted", mentor.bio || ""),
          createElement("p", "demo-card__meta", `Experience: ${mentor.experience || "Senior student peer guidance"}`)
        );
        const expertise = createElement("div", "demo-tags");
        (mentor.expertise || mentor.skills || []).forEach((item) => expertise.append(createElement("span", "tag", item)));
        body.append(expertise);
        const actions = createElement("div", "admin-actions");
        const profile = createElement("a", "button button--secondary", "View profile");
        profile.href = `/pages/student/student-details.html?id=${encodeURIComponent(mentor.id)}`;
        const requests = readDemoState("mentorship-requests", demoMentorshipRequests);
        const existing = requests.find((item) => item.mentorId === mentor.id && !item.received);
        const request = createElement("button", `button ${existing ? "button--secondary" : "button--primary"}`, existing ? `Request ${existing.status} (demo)` : result.isDemo ? "Request mentorship (demo)" : "Request mentorship");
        request.type = "button";
        request.addEventListener("click", async () => {
          if (result.isDemo) {
            const currentRequests = readDemoState("mentorship-requests", demoMentorshipRequests);
            if (currentRequests.some((item) => item.mentorId === mentor.id && !item.received && item.status === "pending")) {
              showToast("A demo request to this mentor is already pending.", "info");
              return;
            }
            writeDemoState("mentorship-requests", [{
              id: `demo-request-${Date.now()}`,
              studentName: "You (demo student)",
              otherStudentName: mentor.fullName,
              requestType: "Sent mentorship request",
              message: "I would appreciate your guidance.",
              status: "pending",
              received: false,
              mentorId: mentor.id,
              date: new Date().toISOString(),
              isDemo: true,
            }, ...currentRequests]);
            request.textContent = "Request pending (demo)";
            request.disabled = true;
            showToast("Demo request saved in this browser only.", "success");
            return;
          }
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
      replaceChildren(list, ...(result.isDemo ? [demoNotice(true, result.error)] : []), ...cards);
    } catch (error) {
      replaceChildren(list, createErrorState(error.message, "Try again", load));
    }
  };
  document.querySelector("#mentor-search")?.addEventListener("input", load);
  if (list) load();
}
