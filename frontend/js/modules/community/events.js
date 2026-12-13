import { getEvents, getEvent } from "../../services/event.service.js";
import { createLoader } from "../../components/loader.js";
import { createErrorState, createEmptyState } from "../../components/states.js";
import { replaceChildren, createElement } from "../../utils/dom.js";

const list = document.querySelector("#event-list");
if (list) {
  const load = async () => {
    replaceChildren(list, createLoader());
    try {
      const result = await getEvents({
        search: document.querySelector("#event-search")?.value,
        category: document.querySelector("#event-category")?.value,
      });
      let events = Array.isArray(result) ? result : result.items || result.data || [];
      if (list.dataset.upcoming === "true") {
        const now = new Date();
        events = events.filter((event) => {
          const date = new Date(event.date);
          return !Number.isNaN(date.valueOf()) && date >= now;
        });
      }
      if (!events.length) {
        replaceChildren(list, createEmptyState("No events match the current filters."));
        return;
      }
      const cards = events.map((event) => {
        const card = createElement("article", "card");
        const body = createElement("div", "card__body");
        body.append(
          createElement("h3", "", event.title || "Untitled event"),
          createElement("p", "student-card__meta", `${event.date || "Date unavailable"} · ${event.venue || "Venue unavailable"}`)
        );
        const link = createElement("a", "button button--secondary", "View event");
        link.href = `./event-details.html?id=${encodeURIComponent(event.id)}`;
        body.append(link);
        card.append(body);
        return card;
      });
      replaceChildren(list, ...cards);
    } catch (error) {
      replaceChildren(list, createErrorState(error.message, "Try again", load));
    }
  };
  document.querySelector("#event-search")?.addEventListener("input", load);
  document.querySelector("#event-category")?.addEventListener("change", load);
  load();
}

const detail = document.querySelector("#event-detail");
if (detail) {
  const id = new URLSearchParams(window.location.search).get("id");
  const load = async () => {
    replaceChildren(detail, createLoader());
    if (!id) {
      replaceChildren(detail, createErrorState("The event identifier is missing."));
      return;
    }
    try {
      const event = await getEvent(id);
      const title = document.querySelector("#event-title");
      if (title) title.textContent = event.title || "Event details";
      replaceChildren(detail,
        createElement("p", "", event.description || "No description available."),
        createElement("p", "student-card__meta", `${event.date || "Date unavailable"} · ${event.venue || "Venue unavailable"} · ${event.category || "General"}`)
      );
    } catch (error) {
      replaceChildren(detail, createErrorState(error.message, "Try again", load));
    }
  };
  load();
}
