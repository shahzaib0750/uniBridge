import { requireRole } from "../../services/auth.service.js";
import { getAdminEvents, createAdminEvent, deleteAdminEvent, updateAdminEvent } from "../../services/admin.service.js";
import { demoEvents, formatDemoDate } from "../../data/demo-data.js";
import { demoNotice, loadRealOrDemo } from "../../data/demo-utils.js";
import { createLoader } from "../../components/loader.js";
import { createErrorState, createEmptyState } from "../../components/states.js";
import { replaceChildren, createElement, setBusy } from "../../utils/dom.js";
import { showToast } from "../../components/toast.js";

if (requireRole(["admin"], "/pages/auth/login.html")) {
  const list = document.querySelector("#admin-event-list");
  const form = document.querySelector("#event-admin-form");

  const load = async () => {
    replaceChildren(list, createLoader());
    const result = await loadRealOrDemo(getAdminEvents, demoEvents);
    try {
      const events = result.items;
      if (!events.length) {
        replaceChildren(list, createEmptyState("No events are available."));
        return;
      }
      const cards = events.map((event) => {
        const card = createElement("article", "card");
        const body = createElement("div", "card__body");
        if (result.isDemo) {
          body.append(
            createElement("span", "demo-kicker", event.category || "Campus event"),
            createElement("h3", "", event.title || "Untitled event"),
            createElement("p", "student-card__meta", `${formatDemoDate(event.date, { dateStyle: "long", timeStyle: "short" })} · ${event.venue || "Venue unavailable"}`),
            createElement("p", "", event.description || "")
          );
          card.append(body);
          return card;
        }
        body.append(createElement("h3", "", event.title || "Untitled event"), createElement("p", "", `${event.date || "Date unavailable"} · ${event.venue || "Venue unavailable"}`));
        const editForm = createElement("form", "form");
        editForm.append(
          createField(event.id, "Title", "title", event.title || ""),
          createField(event.id, "Date and time", "date", (event.date || "").slice(0, 16), "datetime-local"),
          createField(event.id, "Venue", "venue", event.venue || ""),
          createField(event.id, "Category", "category", event.category || ""),
          createField(event.id, "Description", "description", event.description || "", "text", true)
        );
        const save = createElement("button", "button button--secondary", "Save changes");
        save.type = "submit";
        editForm.append(save);
        editForm.addEventListener("submit", async (submitEvent) => {
          submitEvent.preventDefault();
          try {
            await updateAdminEvent(event.id, {
              title: editForm.elements.title.value.trim(),
              date: editForm.elements.date.value,
              venue: editForm.elements.venue.value.trim(),
              category: editForm.elements.category.value.trim(),
              description: editForm.elements.description.value.trim(),
              published: Boolean(event.published),
            });
            showToast("Event updated.", "success");
            load();
          } catch (error) {
            showToast(error.message, "error");
          }
        });
        body.append(editForm);
        const actions = createElement("div", "admin-actions");
        const publish = createElement("button", "button button--primary", event.published ? "Unpublish" : "Publish");
        publish.type = "button";
        publish.addEventListener("click", async () => {
          try {
            await updateAdminEvent(event.id, { ...event, published: !event.published });
            showToast("Event publication updated.", "success");
            load();
          } catch (error) {
            showToast(error.message, "error");
          }
        });
        const remove = createElement("button", "button button--danger", "Delete");
        remove.type = "button";
        remove.addEventListener("click", async () => {
          try {
            await deleteAdminEvent(event.id);
            showToast("Event deleted.", "success");
            load();
          } catch (error) {
            showToast(error.message, "error");
          }
        });
        actions.append(publish, remove);
        body.append(actions);
        card.append(body);
        return card;
      });
      replaceChildren(list, ...(result.isDemo ? [demoNotice(true, result.error)] : []), ...cards);
    } catch (error) {
      replaceChildren(list, createErrorState(error.message, "Try again", load));
    }
  };

  form?.addEventListener("submit", async (event) => {
    event.preventDefault();
    const submit = form.querySelector("[type='submit']");
    setBusy(submit, true);
    try {
      await createAdminEvent({
        title: form.elements.title.value.trim(),
        date: form.elements.date.value,
        venue: form.elements.venue.value.trim(),
        category: form.elements.category.value,
        description: form.elements.description.value.trim(),
      });
      showToast("Event created.", "success");
      form.reset();
      load();
    } catch (error) {
      showToast(error.message, "error");
    } finally {
      setBusy(submit, false);
    }
  });
  load();
}

function createField(recordId, label, name, value, type = "text", multiline = false) {
  const field = createElement("div", "field");
  const safeId = String(recordId || "record").replace(/[^a-zA-Z0-9_-]/g, "-");
  const id = `event-${safeId}-${name}`;
  const labelElement = createElement("label", "field__label", label);
  labelElement.htmlFor = id;
  const input = createElement(multiline ? "textarea" : "input", "field__control");
  input.id = id;
  input.name = name;
  if (multiline) input.rows = 3;
  else input.type = type;
  input.value = value;
  field.append(labelElement, input);
  return field;
}
