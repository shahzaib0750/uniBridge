import { createElement } from "../utils/dom.js";

export function createFooter() {
  const footer = createElement("footer", "footer");
  const inner = createElement("div", "footer__inner container");
  const copyright = createElement("span", "", `© ${new Date().getFullYear()} UniBridge`);
  const links = createElement("nav", "footer__links");
  links.setAttribute("aria-label", "Footer navigation");

  [
    ["About", "/pages/about.html"],
    ["Events", "/pages/events/events.html"],
    ["Scholarships", "/pages/opportunities/scholarships.html"],
    ["Internships", "/pages/opportunities/internships.html"],
    ["Departments", "/pages/university/departments.html"],
    ["Societies", "/pages/university/societies.html"],
    ["Contacts", "/pages/university/contacts.html"],
  ].forEach(([label, href]) => {
    const link = createElement("a", "", label);
    link.href = href;
    links.append(link);
  });

  inner.append(copyright, links);
  footer.append(inner);
  return footer;
}
