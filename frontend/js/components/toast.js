import { createElement } from "../utils/dom.js";

let region;

function getRegion() {
  if (!region) {
    region = createElement("div", "toast-region");
    region.setAttribute("aria-live", "polite");
    region.setAttribute("aria-atomic", "true");
    document.body.append(region);
  }
  return region;
}

export function showToast(message, type = "info") {
  const toast = createElement("div", "toast");
  toast.textContent = message;
  toast.dataset.type = type;
  getRegion().append(toast);

  window.setTimeout(() => toast.remove(), 4500);
}
