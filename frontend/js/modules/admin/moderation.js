import { requireRole } from "../../services/auth.service.js";
import { demoPosts, demoReports } from "../../data/demo-data.js";
import { readDemoState, writeDemoState } from "../../data/demo-utils.js";
import { createElement, replaceChildren } from "../../utils/dom.js";

if (requireRole(["admin"], "/pages/auth/login.html")) {
  const list = document.querySelector("#reported-list");
  if (list) {
    const dismissed = readDemoState("dismissed-reports", []);
    const notice = createElement("p", "demo-notice", "Sample moderation queue · Changes are stored in this browser only; no moderation endpoint is connected.");
    const cards = demoReports.filter((report) => !dismissed.includes(report.id)).map((report) => {
      const post = demoPosts.find((item) => item.id === report.postId);
      const card = createElement("article", "card demo-social-card");
      card.append(
        createElement("span", "demo-kicker", report.status),
        createElement("h2", "", report.title),
        createElement("p", "demo-muted", `${report.reason} · ${post?.authorName || "Student"}`),
        createElement("p", "demo-social-card__copy", post?.content || "")
      );
      const review = createElement("button", "button button--secondary", "Mark reviewed (demo)");
      review.type = "button";
      review.addEventListener("click", () => {
        writeDemoState("dismissed-reports", [...readDemoState("dismissed-reports", []), report.id]);
        card.remove();
      });
      card.append(review);
      return card;
    });
    replaceChildren(list, notice, ...cards);
  }
}
