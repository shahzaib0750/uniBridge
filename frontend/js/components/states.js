import { createElement } from "../utils/dom.js";

export function createEmptyState(message, actionLabel, onAction) {
  const state = createElement("div", "empty-state");
  const content = createElement("div");
  content.append(createElement("p", "", message));

  if (actionLabel && onAction) {
    const action = createElement("button", "button button--primary", actionLabel);
    action.type = "button";
    action.addEventListener("click", onAction);
    content.append(action);
  }

  state.append(content);
  return state;
}

export function createErrorState(message, retryLabel = "Try again", onRetry) {
  const state = createElement("div", "error-state");
  const content = createElement("div");
  content.append(createElement("p", "", message));

  if (onRetry) {
    const retry = createElement("button", "button button--secondary", retryLabel);
    retry.type = "button";
    retry.addEventListener("click", onRetry);
    content.append(retry);
  }

  state.append(content);
  return state;
}
