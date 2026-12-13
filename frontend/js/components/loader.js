import { createElement } from "../utils/dom.js";

export function createLoader(message = "Loading...") {
  const loader = createElement("div", "loading");
  loader.setAttribute("role", "status");
  loader.setAttribute("aria-live", "polite");
  loader.textContent = message;
  return loader;
}
