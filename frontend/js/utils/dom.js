export function createElement(tagName, className, text) {
  const element = document.createElement(tagName);
  if (className) element.className = className;
  if (text !== undefined) element.textContent = text;
  return element;
}

export function replaceChildren(parent, ...children) {
  parent.replaceChildren(...children);
  return parent;
}

export function setBusy(button, busy, busyText = "Please wait...") {
  if (busy) {
    button.dataset.originalText ||= button.textContent;
    button.textContent = busyText;
  } else if (button.dataset.originalText) {
    button.textContent = button.dataset.originalText;
  }
  button.disabled = busy;
}
