import { getOpportunities } from "../../services/opportunity.service.js";
import { demoOpportunities, formatDemoDate } from "../../data/demo-data.js";
import { demoNotice, isDemoMode, loadRealOrDemo, readDemoState, writeDemoState } from "../../data/demo-utils.js";
import { createLoader } from "../../components/loader.js";
import { createErrorState, createEmptyState } from "../../components/states.js";
import { replaceChildren, createElement } from "../../utils/dom.js";

const list = document.querySelector("#opportunity-list");
if (list) {
  const load = async () => {
    replaceChildren(list, createLoader());
    const result = await loadRealOrDemo(() => getOpportunities({
      search: document.querySelector("#opportunity-search")?.value,
    }), demoOpportunities);
    let opportunities = result.items;
    const requestedType = list.dataset.type || document.querySelector("#opportunity-type")?.value || "";
    if (result.isDemo) {
      const search = document.querySelector("#opportunity-search")?.value.trim().toLowerCase() || "";
      opportunities = opportunities.filter((opportunity) =>
        (!search || `${opportunity.title} ${opportunity.organization} ${opportunity.description}`.toLowerCase().includes(search)) &&
        (!requestedType || String(opportunity.type).toLowerCase() === requestedType.toLowerCase())
      );
    } else if (requestedType) {
      opportunities = opportunities.filter((opportunity) => String(opportunity.type || "").toLowerCase() === requestedType.toLowerCase());
    }
    if (!opportunities.length) {
      replaceChildren(list, ...(result.isDemo ? [demoNotice(true, result.error)] : []), createEmptyState("No opportunities match the current filters."));
      return;
    }
    const saved = readDemoState("saved-opportunities", []);
    const cards = opportunities.map((opportunity) => {
      const card = createElement("article", "card demo-card opportunity-card");
      const image = createElement("img", "demo-image demo-image--small");
      image.src = opportunity.image || "";
      image.alt = "";
      image.loading = "lazy";
      const body = createElement("div", "demo-card__body");
      body.append(
        createElement("span", "demo-kicker", opportunity.type || "Opportunity"),
        createElement("h2", "", opportunity.title || "Opportunity"),
        createElement("p", "demo-card__meta", opportunity.organization || "Organization unavailable"),
        createElement("p", "demo-social-card__copy", opportunity.description || ""),
        createElement("p", "demo-card__meta", `Deadline · ${formatDemoDate(opportunity.deadline)}`),
        createElement("p", "demo-muted", opportunity.requirements || opportunity.eligibility || "")
      );
      const actions = createElement("div", "demo-actions");
      const link = createElement("a", "button button--secondary", "View details");
      link.href = `./opportunity-details.html?id=${encodeURIComponent(opportunity.id)}`;
      actions.append(link);
      if (result.isDemo) {
        const isSaved = saved.includes(opportunity.id);
        const save = createElement("button", `button ${isSaved ? "button--secondary" : "button--primary"}`, isSaved ? "Saved (demo)" : "Save (demo)");
        save.type = "button";
        save.addEventListener("click", () => {
          const current = readDemoState("saved-opportunities", []);
          const next = current.includes(opportunity.id) ? current.filter((id) => id !== opportunity.id) : [...current, opportunity.id];
          writeDemoState("saved-opportunities", next);
          save.textContent = next.includes(opportunity.id) ? "Saved (demo)" : "Save (demo)";
        });
        actions.append(save);
      }
      body.append(actions);
      card.append(image, body);
      return card;
    });
    replaceChildren(list, ...(result.isDemo ? [demoNotice(true, result.error)] : []), ...cards);
  };
  document.querySelector("#opportunity-search")?.addEventListener("input", load);
  document.querySelector("#opportunity-type")?.addEventListener("change", load);
  load();
}

const detail = document.querySelector("#opportunity-detail");
if (detail) {
  const id = new URLSearchParams(window.location.search).get("id");
  const load = async () => {
    replaceChildren(detail, createLoader());
    if (!id) {
      replaceChildren(detail, createErrorState("The opportunity identifier is missing."));
      return;
    }
    let liveItems = [];
    let liveError = null;
    if (!isDemoMode()) {
      try {
        const result = await getOpportunities();
        liveItems = Array.isArray(result) ? result : result.items || result.data || [];
      } catch (error) {
        liveError = error;
      }
    }
    const demoItem = demoOpportunities.find((item) => String(item.id) === id);
    const opportunity = liveItems.find((item) => String(item.id) === id) || demoItem;
    if (!opportunity) {
      replaceChildren(detail, createErrorState(liveError?.message || "The opportunity could not be found."));
      return;
    }
    const isDemo = Boolean(demoItem && String(opportunity.id).startsWith("demo-"));
    const title = document.querySelector("#opportunity-title");
    if (title) title.textContent = opportunity.title || "Opportunity details";
    const body = [
      ...(isDemo ? [demoNotice(true, liveError)] : []),
      createElement("span", "demo-kicker", opportunity.type || "Opportunity"),
      createElement("p", "demo-social-card__copy", opportunity.description || "No description available."),
      createElement("p", "student-card__meta", `Organization: ${opportunity.organization || "Unavailable"}`),
      createElement("p", "student-card__meta", `Deadline: ${formatDemoDate(opportunity.deadline)}`),
      createElement("p", "", opportunity.requirements || opportunity.eligibility || "Eligibility requirements are not provided."),
    ];
    if (opportunity.image) {
      const image = createElement("img", "demo-image");
      image.src = opportunity.image;
      image.alt = "";
      body.unshift(image);
    }
    replaceChildren(detail, ...body);
    const applicationUrl = getSafeApplicationUrl(opportunity.applicationUrl);
    if (applicationUrl) {
      const link = createElement("a", "button button--primary", "Open application");
      link.href = applicationUrl;
      link.target = "_blank";
      link.rel = "noopener noreferrer";
      detail.append(link);
    }
  };
  load();
}

function getSafeApplicationUrl(value) {
  if (!value) return null;
  try {
    const url = new URL(value);
    return url.protocol === "http:" || url.protocol === "https:" ? url.href : null;
  } catch {
    return null;
  }
}
