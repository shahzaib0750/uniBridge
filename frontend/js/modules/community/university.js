import { getDepartments, getSocieties, getContacts } from "../../services/university.service.js";
import { createLoader } from "../../components/loader.js";
import { createErrorState, createEmptyState } from "../../components/states.js";
import { replaceChildren, createElement } from "../../utils/dom.js";

const root = document.querySelector("[data-university-section]");
if (root) {
  const load = async () => {
    replaceChildren(root, createLoader());
    const section = root.dataset.universitySection;
    const loaders = { departments: getDepartments, societies: getSocieties, contacts: getContacts };
    try {
      const result = await loaders[section]();
      const items = Array.isArray(result) ? result : result.items || result.data || [];
      if (!items.length) {
        replaceChildren(root, createEmptyState("No university information is available."));
        return;
      }
      const cards = items.map((item) => {
        const card = createElement("article", "card");
        const body = createElement("div", "card__body");
        body.append(
          createElement("h3", "", item.name || item.title || "University information"),
          createElement("p", "", item.description || item.email || item.phone || "")
        );
        card.append(body);
        return card;
      });
      replaceChildren(root, ...cards);
    } catch (error) {
      replaceChildren(root, createErrorState(error.message, "Try again", load));
    }
  };
  load();
}
