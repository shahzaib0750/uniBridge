import { getOpportunities } from "../../services/opportunity.service.js";
import { createLoader } from "../../components/loader.js";
import { createErrorState, createEmptyState } from "../../components/states.js";
import { replaceChildren, createElement } from "../../utils/dom.js";

const list = document.querySelector("#opportunity-list");
if (list) {
  const load = async () => {
    replaceChildren(list, createLoader());
    try {
      const result = await getOpportunities({
        search: document.querySelector("#opportunity-search")?.value,
      });
      let opportunities = Array.isArray(result) ? result : result.items || result.data || [];
      const requestedType = list.dataset.type || document.querySelector("#opportunity-type")?.value;
      if (requestedType) {
        opportunities = opportunities.filter((opportunity) => String(opportunity.type || "").toLowerCase() === requestedType.toLowerCase());
      }
      if (!opportunities.length) {
        replaceChildren(list, createEmptyState("No opportunities match the current filters."));
        return;
      }
      const cards = opportunities.map((opportunity) => {
        const card = createElement("article", "card opportunity-card");
        const body = createElement("div", "card__body");
        body.append(
          createElement("span", "opportunity-type", opportunity.type || "Opportunity"),
          createElement("h3", "", opportunity.title || "Untitled opportunity"),
          createElement("p", "student-card__meta", opportunity.organization || "Organization unavailable")
        );
        const footer = createElement("div", "opportunity-card__footer");
        const link = createElement("a", "button button--secondary", "View details");
        link.href = `./opportunity-details.html?id=${encodeURIComponent(opportunity.id)}`;
        footer.append(link);
        body.append(footer);
        card.append(body);
        return card;
      });
      replaceChildren(list, ...cards);
    } catch (error) {
      replaceChildren(list, createErrorState(error.message, "Try again", load));
    }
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
    try {
      const result = await getOpportunities();
      const opportunities = Array.isArray(result) ? result : result.items || result.data || [];
      const opportunity = opportunities.find((item) => String(item.id) === id);
      if (!opportunity) {
        replaceChildren(detail, createErrorState("The opportunity is not present in the current opportunities list."));
        return;
      }
      const title = document.querySelector("#opportunity-title");
      if (title) title.textContent = opportunity.title || "Opportunity details";
      replaceChildren(detail,
        createElement("p", "", opportunity.description || "No description available."),
        createElement("p", "student-card__meta", `Organization: ${opportunity.organization || "Unavailable"}`),
        createElement("p", "student-card__meta", `Deadline: ${opportunity.deadline || "Not provided"}`),
        createElement("p", "", opportunity.requirements || "Eligibility requirements are not provided.")
      );
      const applicationUrl = getSafeApplicationUrl(opportunity.applicationUrl);
      if (applicationUrl) {
        const link = createElement("a", "button button--primary", "Open application");
        link.href = applicationUrl;
        link.target = "_blank";
        link.rel = "noopener noreferrer";
        detail.append(link);
      }
    } catch (error) {
      replaceChildren(detail, createErrorState(error.message, "Try again", load));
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
