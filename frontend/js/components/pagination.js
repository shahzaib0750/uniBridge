import { createElement } from "../utils/dom.js";

export function createPagination({ page = 1, totalPages = 1, onPageChange }) {
  const navigation = createElement("nav", "pagination");
  navigation.setAttribute("aria-label", "Pagination");

  for (let pageNumber = 1; pageNumber <= totalPages; pageNumber += 1) {
    const button = createElement("button", "pagination__button", String(pageNumber));
    button.type = "button";
    if (pageNumber === page) {
      button.classList.add("is-active");
      button.setAttribute("aria-current", "page");
    }
    button.addEventListener("click", () => onPageChange(pageNumber));
    navigation.append(button);
  }

  return navigation;
}
