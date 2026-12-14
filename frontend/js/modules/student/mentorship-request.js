import { requireRole } from "../../services/auth.service.js";
import { getMentorshipRequests } from "../../services/mentorship.service.js";
import { demoMentorshipRequests } from "../../data/demo-data.js";
import { demoNotice, loadRealOrDemo, readDemoState } from "../../data/demo-utils.js";
import { createLoader } from "../../components/loader.js";
import { createErrorState } from "../../components/states.js";
import { createElement, replaceChildren } from "../../utils/dom.js";

if (requireRole(["student"], "/pages/auth/login.html")) {
  const content = document.querySelector("#mentorship-request-detail");
  const id = new URLSearchParams(window.location.search).get("id");
  const load = async () => {
    replaceChildren(content, createLoader());
    if (!id) {
      replaceChildren(content, createErrorState("A mentorship request identifier is required."));
      return;
    }
    try {
      const result = await loadRealOrDemo(getMentorshipRequests, demoMentorshipRequests);
      const requests = result.isDemo ? readDemoState("mentorship-requests", result.items) : result.items;
      const request = requests.find((item) => String(item.id) === id);
      if (!request) {
        replaceChildren(content, createErrorState("The request is not in the current request list."));
        return;
      }
      const card = createElement("article", "card");
      const body = createElement("div", "card__body");
      body.append(
        ...(result.isDemo ? [demoNotice(true, result.error)] : []),
        createElement("h2", "", request.otherStudentName || request.studentName || "Mentorship request"),
        createElement("p", "", `Status: ${request.status || "Pending"}`),
        createElement("p", "", request.message || "No message was provided."),
        createElement("p", "student-card__meta", `${request.requestType || "Mentorship request"} · ${new Intl.DateTimeFormat("en", { dateStyle: "medium" }).format(new Date(request.date))}`)
      );
      card.append(body);
      replaceChildren(content, card);
    } catch (error) {
      replaceChildren(content, createErrorState(error.message, "Try again", load));
    }
  };
  if (content) load();
}
