import { requireRole } from "../../services/auth.service.js";
import { getMentorshipRequests, updateMentorshipRequest } from "../../services/mentorship.service.js";
import { demoMentorshipRequests } from "../../data/demo-data.js";
import { demoNotice, loadRealOrDemo, readDemoState, writeDemoState } from "../../data/demo-utils.js";
import { createLoader } from "../../components/loader.js";
import { createErrorState, createEmptyState } from "../../components/states.js";
import { replaceChildren, createElement } from "../../utils/dom.js";
import { showToast } from "../../components/toast.js";

if (requireRole(["student"], "/pages/auth/login.html")) {
  const list = document.querySelector("#request-list");

  const load = async () => {
    replaceChildren(list, createLoader());
    const result = await loadRealOrDemo(getMentorshipRequests, demoMentorshipRequests);
    try {
      const requests = result.isDemo ? readDemoState("mentorship-requests", result.items) : result.items;
      if (!requests.length) {
        replaceChildren(list, createEmptyState("You have no mentorship requests."));
        return;
      }

      const rows = requests.map((request) => {
        const row = createElement("article", "request");
        const person = createElement("div");
        person.append(
          createElement("strong", "", request.otherStudentName || request.studentName || "Student"),
          createElement("div", "student-card__meta", request.requestType || "Mentorship request"),
          createElement("p", "demo-muted", request.message || ""),
          request.date ? createElement("time", "demo-muted", new Intl.DateTimeFormat("en", { dateStyle: "medium" }).format(new Date(request.date))) : createElement("span")
        );
        const status = createElement("span", `status status--${String(request.status || "pending").toLowerCase()}`, request.status || "pending");
        const details = createElement("a", "button button--secondary", "Details");
        details.href = `/pages/mentorship/request-details.html?id=${encodeURIComponent(request.id)}`;
        row.append(person, status, details);

        if (request.status === "pending" && request.received) {
          const actions = createElement("div", "request__actions");
          ["accepted", "declined"].forEach((statusValue) => {
            const button = createElement("button", `button ${statusValue === "accepted" ? "button--primary" : "button--secondary"}`, statusValue === "accepted" ? "Accept" : "Decline");
            button.type = "button";
            button.addEventListener("click", async () => {
              if (result.isDemo) {
                const updated = readDemoState("mentorship-requests", result.items).map((item) =>
                  item.id === request.id ? { ...item, status: statusValue } : item
                );
                writeDemoState("mentorship-requests", updated);
                showToast(`Demo request ${statusValue}; saved in this browser only.`, "success");
                load();
                return;
              }
              try {
                await updateMentorshipRequest(request.id, statusValue);
                showToast(`Request ${statusValue}.`, "success");
                load();
              } catch (error) {
                showToast(error.message, "error");
              }
            });
            actions.append(button);
          });
          row.append(actions);
        }
        return row;
      });
      replaceChildren(list, ...(result.isDemo ? [demoNotice(true, result.error)] : []), ...rows);
    } catch (error) {
      replaceChildren(list, createErrorState(error.message, "Try again", load));
    }
  };

  load();
}
