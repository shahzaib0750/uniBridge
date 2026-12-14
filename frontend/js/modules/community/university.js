import { getDepartments, getSocieties, getContacts } from "../../services/university.service.js";
import { demoContacts, demoDepartments, demoSocieties } from "../../data/demo-data.js";
import { demoNotice, loadRealOrDemo, readDemoState, writeDemoState } from "../../data/demo-utils.js";
import { replaceChildren, createElement } from "../../utils/dom.js";

const root = document.querySelector("[data-university-section]");
if (root) {
  const section = root.dataset.universitySection;
  const loaders = { departments: getDepartments, societies: getSocieties, contacts: getContacts };
  const demos = { departments: demoDepartments, societies: demoSocieties, contacts: demoContacts };

  const load = async () => {
    const result = await loadRealOrDemo(loaders[section], demos[section]);
    const toolbar = createElement("div", "demo-filter-row");
    const searchField = createElement("div", "field");
    const searchLabel = createElement("label", "field__label", `Search ${section}`);
    const search = createElement("input", "search-field");
    search.type = "search";
    search.placeholder = `Search ${section}`;
    searchLabel.htmlFor = `${section}-demo-search`;
    search.id = `${section}-demo-search`;
    searchField.append(searchLabel, search);

    const categoryField = createElement("div", "field");
    const categoryLabel = createElement("label", "field__label", "Category");
    const category = createElement("select", "field__control");
    categoryLabel.htmlFor = `${section}-demo-category`;
    category.id = `${section}-demo-category`;
    const allCategories = createElement("option", "", "All categories");
    allCategories.value = "";
    category.append(allCategories);
    [...new Set(result.items.map((item) => item.category).filter(Boolean))].forEach((value) => {
      const option = createElement("option", "", value);
      option.value = value;
      category.append(option);
    });
    categoryField.append(categoryLabel, category);
    toolbar.append(searchField, categoryField);

    const render = () => {
      const query = search.value.trim().toLowerCase();
      const categoryValue = category.value;
      const items = result.items.filter((item) =>
        (!query || `${item.name || ""} ${item.description || ""} ${(item.programs || []).join(" ")}`.toLowerCase().includes(query)) &&
        (!categoryValue || item.category === categoryValue)
      );
      const cards = items.map((item) => {
        const card = createElement("article", "card demo-card");
        const visual = createElement("div", "demo-card__visual");
        if (item.image) {
          const image = createElement("img", "demo-image");
          image.src = item.image;
          image.alt = "";
          image.loading = "lazy";
          visual.append(image);
        }
        visual.append(createElement("span", "demo-kicker demo-card__visual-label", item.category || section));

        const body = createElement("div", "demo-card__body");
        body.append(createElement("h2", "", item.name || item.title || "University information"));
        body.append(createElement("p", "demo-social-card__copy", item.description || ""));
        if (section === "departments") {
          body.append(createElement("p", "demo-card__meta", `${Number(item.students || 0).toLocaleString()} students`));
          const details = createElement("details", "demo-details");
          details.append(createElement("summary", "", "Available programs"));
          const programs = createElement("ul");
          (item.programs || []).forEach((program) => programs.append(createElement("li", "", program)));
          details.append(programs);
          body.append(details);
          const explore = createElement("a", "button button--primary", "Explore students");
          explore.href = `../student/students.html?department=${encodeURIComponent(item.name)}`;
          body.append(explore);
        } else if (section === "societies") {
          body.append(createElement("p", "demo-card__meta", `${item.members || 0} members · ${item.category || "Campus society"}`));
          const memberships = readDemoState("society-memberships", []);
          const joined = memberships.includes(item.id);
          const join = createElement("button", `button ${joined ? "button--secondary" : "button--primary"}`, joined ? "Joined (demo)" : "Join society (demo)");
          join.type = "button";
          join.addEventListener("click", () => {
            const current = readDemoState("society-memberships", []);
            const next = current.includes(item.id) ? current.filter((id) => id !== item.id) : [...current, item.id];
            writeDemoState("society-memberships", next);
            join.textContent = next.includes(item.id) ? "Joined (demo)" : "Join society (demo)";
          });
          body.append(join);
        } else {
          body.append(
            createElement("p", "demo-card__meta", item.email || ""),
            createElement("p", "demo-card__meta", item.phone || ""),
            createElement("p", "demo-card__meta", item.hours || "")
          );
        }
        card.append(visual, body);
        return card;
      });

      replaceChildren(root, toolbar, ...(result.isDemo ? [demoNotice(true, result.error)] : []), ...cards);
    };

    search.addEventListener("input", render);
    category.addEventListener("change", render);
    render();
  };
  load();
}
