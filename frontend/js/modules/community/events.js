import { getEvents, getEvent } from "../../services/event.service.js";
import { demoEvents, formatDemoDate } from "../../data/demo-data.js";
import { demoNotice, loadRealOrDemo, readDemoState, writeDemoState } from "../../data/demo-utils.js";
import { createLoader } from "../../components/loader.js";
import { createErrorState, createEmptyState } from "../../components/states.js";
import { replaceChildren, createElement } from "../../utils/dom.js";

const list = document.querySelector("#event-list");
if (list) {
  const load = async () => {
    replaceChildren(list, createLoader());
    const result = await loadRealOrDemo(() => getEvents({
      search: document.querySelector("#event-search")?.value,
      category: document.querySelector("#event-category")?.value,
    }), demoEvents);
    let events = result.items;
    if (result.isDemo) {
      const search = document.querySelector("#event-search")?.value.trim().toLowerCase() || "";
      const category = document.querySelector("#event-category")?.value || "";
      events = events.filter((event) =>
        (!search || `${event.title} ${event.description} ${event.venue} ${event.organizer}`.toLowerCase().includes(search)) &&
        (!category || event.category.toLowerCase() === category.toLowerCase())
      );
    }
    if (list.dataset.upcoming === "true") {
      const now = new Date();
      events = events.filter((event) => {
        const date = new Date(event.date);
        return !Number.isNaN(date.valueOf()) && date >= now;
      });
    }
    if (!events.length) {
      replaceChildren(list, ...(result.isDemo ? [demoNotice(true, result.error)] : []), createEmptyState("No events match the current filters."));
      return;
    }
    const registrations = readDemoState("event-registrations", []);
    const cards = events.map((event) => {
      const card = createElement("article", "card demo-card");
      const image = createElement("img", "demo-image");
      image.src = event.image || "";
      image.alt = "";
      image.loading = "lazy";
      const body = createElement("div", "demo-card__body");
      body.append(
        createElement("span", "demo-kicker", event.category || "Campus event"),
        createElement("h2", "", event.title || "Campus event"),
        createElement("p", "demo-card__meta", `${formatDemoDate(event.date, { dateStyle: "long", timeStyle: "short" })} · ${event.venue || event.location || "Campus venue"}`),
        createElement("p", "demo-social-card__copy", event.description || "")
      );
      const actions = createElement("div", "demo-actions");
      const link = createElement("a", "button button--secondary", "View event");
      link.href = `./event-details.html?id=${encodeURIComponent(event.id)}`;
      actions.append(link);
      if (result.isDemo) {
        const registered = registrations.includes(event.id);
        const register = createElement("button", `button ${registered ? "button--secondary" : "button--primary"}`, registered ? "Registered (demo)" : "Register (demo)");
        register.type = "button";
        register.addEventListener("click", () => {
          const current = readDemoState("event-registrations", []);
          const next = current.includes(event.id) ? current.filter((id) => id !== event.id) : [...current, event.id];
          writeDemoState("event-registrations", next);
          register.textContent = next.includes(event.id) ? "Registered (demo)" : "Register (demo)";
        });
        actions.append(register);
      }
      body.append(actions);
      card.append(image, body);
      return card;
    });
    replaceChildren(list, ...(result.isDemo ? [demoNotice(true, result.error)] : []), ...cards);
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
    const demoEvent = demoEvents.find((item) => String(item.id) === id);
    const result = await loadRealOrDemo(
      async () => {
        const response = await getEvent(id);
        return [response.event || response];
      },
      demoEvent ? [demoEvent] : []
    );
    const event = result.items.find((item) => String(item.id) === id) || result.items[0];
    if (!event) {
      replaceChildren(detail, createErrorState(result.error?.message || "The event could not be found."));
      return;
    }
    const title = document.querySelector("#event-title");
    if (title) title.textContent = event.title || "Event details";
    const body = [
      ...(result.isDemo ? [demoNotice(true, result.error)] : []),
      createElement("span", "demo-kicker", event.category || "Campus event"),
      createElement("p", "demo-social-card__copy", event.description || "No description available."),
      createElement("p", "student-card__meta", `${formatDemoDate(event.date, { dateStyle: "long", timeStyle: "short" })} · ${event.venue || event.location || "Venue unavailable"}`),
    ];
    if (event.image) {
      const image = createElement("img", "demo-image");
      image.src = event.image;
      image.alt = "";
      body.unshift(image);
    }
    replaceChildren(detail, ...body);
  };
  load();
}
