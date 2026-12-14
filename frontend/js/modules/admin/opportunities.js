import { requireRole } from "../../services/auth.service.js";
import { getAdminOpportunities, createAdminOpportunity, updateAdminOpportunity } from "../../services/admin.service.js";
import { demoOpportunities, formatDemoDate } from "../../data/demo-data.js";
import { demoNotice, loadRealOrDemo } from "../../data/demo-utils.js";
import { createLoader } from "../../components/loader.js";
import { createErrorState, createEmptyState } from "../../components/states.js";
import { replaceChildren, createElement, setBusy } from "../../utils/dom.js";
import { showToast } from "../../components/toast.js";

if (requireRole(["admin"], "/pages/auth/login.html")) {
  const list = document.querySelector("#admin-opportunity-list");
  const form = document.querySelector("#opportunity-admin-form");

  const load = async () => {
    replaceChildren(list, createLoader());
    const result = await loadRealOrDemo(getAdminOpportunities, demoOpportunities);
    try {
      const opportunities = result.items;
      if (!opportunities.length) {
        replaceChildren(list, createEmptyState("No opportunities are available."));
        return;
      }
      const cards = opportunities.map((opportunity) => {
        const card = createElement("article", "card");
        const body = createElement("div", "card__body");
        if (result.isDemo) {
          body.append(
            createElement("span", "demo-kicker", opportunity.type || "Opportunity"),
            createElement("h3", "", opportunity.title || "Untitled opportunity"),
            createElement("p", "student-card__meta", `${opportunity.organization || "Organization"} · Deadline ${formatDemoDate(opportunity.deadline)}`),
            createElement("p", "", opportunity.description || ""),
            createElement("p", "demo-muted", opportunity.requirements || "")
          );
          card.append(body);
          return card;
        }
        body.append(createElement("h3", "", opportunity.title || "Untitled opportunity"), createElement("p", "", `${opportunity.type || "Opportunity"} · Deadline: ${opportunity.deadline || "Not provided"}`));
        const editForm = createElement("form", "form");
        editForm.dataset.opportunityEdit = "";
        editForm.append(
          createField(opportunity.id, "Title", "title", opportunity.title || ""),
          createField(opportunity.id, "Type", "type", opportunity.type || "scholarship"),
          createField(opportunity.id, "Organization", "organization", opportunity.organization || ""),
          createField(opportunity.id, "Deadline", "deadline", (opportunity.deadline || "").slice(0, 10), "date"),
          createField(opportunity.id, "Application URL", "applicationUrl", opportunity.applicationUrl || "", "url"),
          createField(opportunity.id, "Description", "description", opportunity.description || "", "text", true)
        );
        const save = createElement("button", "button button--secondary", "Save changes");
        save.type = "submit";
        editForm.append(save);
        editForm.addEventListener("submit", async (event) => {
          event.preventDefault();
          try {
            await updateAdminOpportunity(opportunity.id, {
              title: editForm.elements.title.value.trim(),
              type: editForm.elements.type.value.trim(),
              organization: editForm.elements.organization.value.trim(),
              deadline: editForm.elements.deadline.value,
              applicationUrl: editForm.elements.applicationUrl.value.trim(),
              description: editForm.elements.description.value.trim(),
            });
            showToast("Opportunity updated.", "success");
            load();
          } catch (error) {
            showToast(error.message, "error");
          }
        });
        body.append(editForm);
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
      await createAdminOpportunity({
        title: form.elements.title.value.trim(),
        type: form.elements.type.value,
        organization: form.elements.organization.value.trim(),
        deadline: form.elements.deadline.value,
        description: form.elements.description.value.trim(),
        applicationUrl: form.elements.applicationUrl.value.trim(),
      });
      showToast("Opportunity created.", "success");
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
  const id = `opportunity-${safeId}-${name}`;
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
