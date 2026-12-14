import { demoMentors, demoMentorshipRequests } from "../../data/demo-data.js";
import { demoNotice, makeAvatar, readDemoState } from "../../data/demo-utils.js";
import { createElement, replaceChildren } from "../../utils/dom.js";

const list = document.querySelector("#mentor-preview");
const notice = document.querySelector("#mentorship-preview-notice");

if (list) {
  const requests = readDemoState("mentorship-requests", demoMentorshipRequests);
  const cards = demoMentors.slice(0, 3).map((mentor) => {
    const card = createElement("article", "card demo-social-card");
    const person = createElement("div", "demo-person");
    person.append(makeAvatar(mentor.fullName, mentor.avatar), createElement("strong", "", mentor.fullName));
    card.append(
      person,
      createElement("span", "demo-kicker", `${mentor.availability} · Semester ${mentor.semester}`),
      createElement("p", "demo-muted", `${mentor.department} · ${mentor.expertise.slice(0, 2).join(" · ")}`),
      createElement("p", "", mentor.bio)
    );
    return card;
  });
  if (notice) notice.replaceChildren(demoNotice(true), createElement("p", "demo-muted", `${requests.length} sample mentorship requests are ready to explore.`));
  replaceChildren(list, ...cards);
}
