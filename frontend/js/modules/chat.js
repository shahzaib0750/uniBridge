import { demoConversations } from "../data/demo-data.js";
import { makeAvatar, readDemoState, writeDemoState } from "../data/demo-utils.js";
import { createElement, replaceChildren } from "../utils/dom.js";

const conversationsRoot = document.querySelector("#chat-conversations");
const header = document.querySelector("#chat-header");
const history = document.querySelector("#chat-history");
const search = document.querySelector("#chat-search");
const form = document.querySelector("#chat-form");
const messageInput = document.querySelector("#chat-message");

if (conversationsRoot && header && history && form && messageInput) {
  let selectedId = demoConversations[0].id;

  const allConversations = () => demoConversations.map((conversation) => {
    const stored = readDemoState("chat-messages", {})[conversation.id];
    return { ...conversation, messages: stored || conversation.messages };
  });

  const render = () => {
    const conversations = allConversations();
    const selected = conversations.find((conversation) => conversation.id === selectedId) || conversations[0];
    const query = search.value.trim().toLowerCase();
    const visible = conversations.filter((conversation) =>
      `${conversation.name} ${conversation.preview}`.toLowerCase().includes(query)
    );

    replaceChildren(conversationsRoot, ...(visible.length ? visible.map((conversation) => {
      const item = createElement("button", `demo-chat__conversation${conversation.id === selected.id ? " is-selected" : ""}`);
      item.type = "button";
      item.setAttribute("aria-pressed", String(conversation.id === selected.id));
      item.append(makeAvatar(conversation.name, conversation.avatar, "demo-avatar"));
      const copy = createElement("span", "demo-chat__conversation-copy");
      copy.append(
        createElement("strong", "", conversation.name),
        createElement("span", "", conversation.messages.at(-1)?.text || conversation.preview)
      );
      item.append(copy);
      if (conversation.unread && conversation.id !== selected.id) {
        const unread = createElement("span", "demo-chat__unread");
        unread.setAttribute("aria-label", `${conversation.unread} unread messages`);
        item.append(unread);
      } else {
        item.append(createElement("time", "demo-chat__time", conversation.id === selected.id ? "Open" : conversation.time));
      }
      item.addEventListener("click", () => {
        selectedId = conversation.id;
        render();
      });
      return item;
    }) : [createElement("p", "demo-muted", "No conversations match your search.")]));

    if (!selected) return;
    replaceChildren(header,
      makeAvatar(selected.name, selected.avatar, "demo-avatar"),
      (() => {
        const identity = createElement("div");
        identity.append(createElement("strong", "", selected.name), createElement("span", "", "Student community · demo conversation"));
        return identity;
      })()
    );
    replaceChildren(history, ...selected.messages.map((message) => {
      const row = createElement("article", `demo-chat__message${message.sender === "me" ? " is-mine" : ""}`);
      row.append(
        createElement("p", "", message.text),
        createElement("time", "", message.time)
      );
      return row;
    }));
    history.scrollTop = history.scrollHeight;
  };

  search.addEventListener("input", render);
  form.addEventListener("submit", (event) => {
    event.preventDefault();
    const text = messageInput.value.trim();
    if (!text) return;
    const messages = readDemoState("chat-messages", {});
    const selected = allConversations().find((conversation) => conversation.id === selectedId);
    if (!selected) return;
    messages[selectedId] = [
      ...(messages[selectedId] || selected.messages),
      { sender: "me", text, time: new Intl.DateTimeFormat("en", { hour: "numeric", minute: "2-digit" }).format(new Date()) },
    ];
    writeDemoState("chat-messages", messages);
    messageInput.value = "";
    render();
    messageInput.focus();
  });

  render();
}
