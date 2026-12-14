import { requireRole } from "../../services/auth.service.js";
import { getAdminDashboard } from "../../services/admin.service.js";
import { demoAdminMetrics } from "../../data/demo-data.js";
import { demoNotice, isDemoMode } from "../../data/demo-utils.js";
import { createLoader } from "../../components/loader.js";
import { createErrorState } from "../../components/states.js";
import { replaceChildren } from "../../utils/dom.js";

if (requireRole(["admin"], "/pages/auth/login.html")) {
  const overview = document.querySelector("#admin-overview");
  const activity = document.querySelector("#recent-activity");
  const load = async () => {
    replaceChildren(overview, createLoader());
    replaceChildren(activity, createLoader());
    let result;
    let demo = false;
    let error = null;
    try {
      if (isDemoMode()) throw new Error("Demo mode is enabled.");
      result = await getAdminDashboard();
      if (!result || !Object.hasOwn(result, "totalUsers")) throw new Error("No dashboard metrics are available.");
    } catch (requestError) {
      result = demoAdminMetrics;
      demo = true;
      error = requestError;
    }
    try {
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
      replaceChildren(overview, ...(demo ? [demoNotice(true, error)] : []), ...cards);
      const items = result.recentActivity || [];
      if (demo) {
        replaceChildren(activity, demoNotice(true, error), ...items.map((item) => {
          const p = document.createElement("p");
          p.textContent = item.description || item.title || "Activity";
          return p;
        }));
      } else if (!items.length) {
        replaceChildren(activity, document.createTextNode("No recent activity."));
      } else {
        replaceChildren(activity, ...items.map((item) => {
          const p = document.createElement("p");
          p.textContent = item.description || item.title || "Activity";
          return p;
        }));
      }
    } catch (renderError) {
      replaceChildren(overview, createErrorState(renderError.message, "Try again", load));
      replaceChildren(activity, document.createTextNode(""));
    }
  };
  load();
}
