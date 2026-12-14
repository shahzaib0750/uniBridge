import { demoCampusInformation, demoUniversity } from "../../data/demo-data.js";
import { createElement, replaceChildren } from "../../utils/dom.js";

const description = document.querySelector("[data-campus-description]");
const address = document.querySelector("[data-campus-address]");
const information = document.querySelector("[data-campus-information]");

if (description) description.textContent = demoUniversity.description;
if (address) address.textContent = `${demoUniversity.address} · Established ${demoUniversity.established}`;
if (information) {
  replaceChildren(information, ...demoCampusInformation.map((item) => {
    const card = createElement("article", "card demo-card");
    const body = createElement("div", "demo-card__body");
    body.append(createElement("h3", "", item.title), createElement("p", "demo-social-card__copy", item.description));
    card.append(body);
    return card;
  }));
}
