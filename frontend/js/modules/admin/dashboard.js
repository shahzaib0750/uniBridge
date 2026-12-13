import { requireRole } from "../../services/auth.service.js";
import { getAdminDashboard } from "../../services/admin.service.js";
import { createLoader } from "../../components/loader.js";
import { createErrorState } from "../../components/states.js";
import { replaceChildren } from "../../utils/dom.js";

if (requireRole(["admin"], "/pages/auth/login.html")) {
  const overview = document.querySelector("#admin-overview");
  const activity = document.querySelector("#recent-activity");
  const load = async () => {
    replaceChildren(overview, createLoader());
    replaceChildren(activity, createLoader());
    try {
      const result = await getAdminDashboard();
      const metrics = [
        ["Total users", result.totalUsers],
        ["Active users", result.activeUsers],
        ["Events", result.eventCount],
        ["Opportunities", result.opportunityCount],
      ];
      const cards = metrics.map(([label, value]) => {
        const card = document.createElement("article");
        card.className = "card metric";
        const body = document.createElement("div");
        body.className = "card__body";
        const strong = document.createElement("strong");
        strong.textContent = String(value ?? 0);
        body.append(strong, document.createTextNode(label));
        card.append(body);
        return card;
      });
      replaceChildren(overview, ...cards);
      const items = result.recentActivity || [];
      if (!items.length) {
        replaceChildren(activity, document.createTextNode("No recent activity."));
      } else {
        replaceChildren(activity, ...items.map((item) => {
          const p = document.createElement("p");
          p.textContent = item.description || item.title || "Activity";
          return p;
        }));
      }
    } catch (error) {
      replaceChildren(overview, createErrorState(error.message, "Try again", load));
      replaceChildren(activity, document.createTextNode(""));
    }
  };
  load();
}
