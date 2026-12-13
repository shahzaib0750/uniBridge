import { requireRole } from "../../services/auth.service.js";
import { getMentorshipRequests } from "../../services/mentorship.service.js";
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
      const result = await getMentorshipRequests();
      const requests = Array.isArray(result) ? result : result.items || result.data || [];
      const request = requests.find((item) => String(item.id) === id);
      if (!request) {
        replaceChildren(content, createErrorState("The request is not in the current request list."));
        return;
      }
      const card = createElement("article", "card");
      const body = createElement("div", "card__body");
      body.append(
        createElement("h2", "", request.otherStudentName || request.studentName || "Mentorship request"),
        createElement("p", "", `Status: ${request.status || "Pending"}`),
        createElement("p", "", request.message || "No message was provided.")
      );
      card.append(body);
      replaceChildren(content, card);
    } catch (error) {
      replaceChildren(content, createErrorState(error.message, "Try again", load));
    }
  };
  if (content) load();
}
