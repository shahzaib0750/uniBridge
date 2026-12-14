import { isAuthenticated } from "../../services/auth.service.js";
import { demoNotice, getDemoPosts, readDemoState, writeDemoState } from "../../data/demo-utils.js";
import { createErrorState } from "../../components/states.js";
import { createElement, replaceChildren } from "../../utils/dom.js";
import { showToast } from "../../components/toast.js";

const state = document.querySelector("#edit-post-state");
if (state) {
  if (!isAuthenticated()) {
    state.replaceChildren(createErrorState("Sign in to edit a post."));
  } else {
    const id = new URLSearchParams(window.location.search).get("id");
    const demoPost = getDemoPosts().find((post) => String(post.id) === id);
    if (!demoPost) {
      state.replaceChildren(createErrorState("Live post editing is not available because the backend has no update-post endpoint."));
    } else {
      const post = { ...demoPost, ...readDemoState("forum-post-overrides", {})[id] };
      const form = createElement("form", "form card card__body create-post-form");
      const titleField = createField("Title", "title", post.title, "input");
      const categoryField = createField("Category", "category", post.category, "select");
      const contentField = createField("Content", "content", post.content, "textarea");
      categoryField.input.append(...["Academic", "Career", "Technology", "Campus life", "Student life", "Societies", "Arts & culture", "Opportunities", "Wellbeing", "Community"].map((item) => {
        const option = createElement("option", "", item);
        option.value = item;
        return option;
      }));
      categoryField.input.value = post.category;
      form.append(demoNotice(true), titleField.field, categoryField.field, contentField.field);
      const save = createElement("button", "button button--primary", "Save demo edit");
      save.type = "submit";
      form.append(save);
      form.addEventListener("submit", (event) => {
        event.preventDefault();
        const existing = readDemoState("forum-post-overrides", {});
        writeDemoState("forum-post-overrides", {
          ...existing,
          [id]: {
            title: form.elements.title.value.trim(),
            category: form.elements.category.value,
            content: form.elements.content.value.trim(),
          },
        });
        showToast("Demo edit saved in this browser only.", "success");
        window.location.assign(`./post-details.html?id=${encodeURIComponent(id)}`);
      });
      replaceChildren(state, form);
    }
  }
}

function createField(label, name, value, type) {
  const field = createElement("div", "field");
  const id = `demo-post-${name}`;
  const labelElement = createElement("label", "field__label", label);
  labelElement.htmlFor = id;
  const input = createElement(type === "textarea" ? "textarea" : type, "field__control");
  input.id = id;
  input.name = name;
  input.value = value || "";
  if (type === "textarea") input.rows = 7;
  field.append(labelElement, input);
  return { field, input };
}
