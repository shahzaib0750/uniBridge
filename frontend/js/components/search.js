import { createElement } from "../utils/dom.js";

export function createSearchField({ label = "Search", placeholder = "Search...", onInput }) {
  const field = createElement("div", "field");
  const inputId = `search-${Math.random().toString(36).slice(2)}`;
  const labelElement = createElement("label", "field__label", label);
  labelElement.htmlFor = inputId;
  const input = createElement("input", "search-field");
  input.id = inputId;
  input.type = "search";
  input.placeholder = placeholder;
  input.addEventListener("input", () => onInput(input.value));
  field.append(labelElement, input);
  return field;
}
