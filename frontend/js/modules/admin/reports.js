import { requireRole } from "../../services/auth.service.js";
import { demoReports, demoPosts } from "../../data/demo-data.js";
import { createErrorState } from "../../components/states.js";
import { createElement, replaceChildren } from "../../utils/dom.js";
import { readDemoState, writeDemoState } from "../../data/demo-utils.js";

if (requireRole(["admin", "administrator"], "/pages/auth/login.html")) {
  const content = document.querySelector("#reports-state");
  if (content) {
    const dismissed = readDemoState("dismissed-reports", []);
    const notice = createElement("p", "demo-notice", "Sample moderation queue · Changes are stored in this browser only; no report service is connected.");
    const rows = demoReports.filter((report) => !dismissed.includes(report.id)).map((report) => {
      const card = createElement("article", "card demo-social-card");
      const body = demoPosts.find((post) => post.id === report.postId);
      card.append(
        createElement("span", "demo-kicker", report.status),
        createElement("h2", "", report.title),
        createElement("p", "", `${report.reason} · ${body?.authorName || "Student"}`),
        createElement("p", "demo-muted", body?.content || "")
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
    replaceChildren(content, notice, ...rows);
  }
}
