import { createElement } from "../utils/dom.js";

export function openModal({ title, content, confirmLabel, onConfirm }) {
  const backdrop = createElement("div", "modal-backdrop");
  backdrop.setAttribute("role", "presentation");

  const modal = createElement("div", "modal");
  modal.setAttribute("role", "dialog");
  modal.setAttribute("aria-modal", "true");

  const header = createElement("div", "modal__header");
  const heading = createElement("h2", "", title);
  const close = createElement("button", "modal__close", "\u00d7");
  close.type = "button";
  close.setAttribute("aria-label", "Close dialog");
  header.append(heading, close);

  const body = createElement("div", "modal__body");
  if (typeof content === "string") body.textContent = content;
  else body.append(content);

  const footer = createElement("div", "modal__footer");
  const cancel = createElement("button", "button button--secondary", "Cancel");
  cancel.type = "button";
  footer.append(cancel);

  let confirm;
  if (confirmLabel && onConfirm) {
    confirm = createElement("button", "button button--primary", confirmLabel);
    confirm.type = "button";
    footer.append(confirm);
  }

  modal.append(header, body, footer);
  backdrop.append(modal);
  document.body.append(backdrop);

  const closeModal = () => backdrop.remove();
  close.addEventListener("click", closeModal);
  cancel.addEventListener("click", closeModal);
  backdrop.addEventListener("click", (event) => {
    if (event.target === backdrop) closeModal();
  });
  if (confirm) {
    confirm.addEventListener("click", async () => {
      await onConfirm();
      closeModal();
    });
  }

  close.focus();
  return { close: closeModal };
}
