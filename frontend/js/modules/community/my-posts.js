import { requireRole, getSavedUser } from "../../services/auth.service.js";
import { getPosts } from "../../services/forum.service.js";
import { createLoader } from "../../components/loader.js";
import { createErrorState, createEmptyState } from "../../components/states.js";
import { createElement, replaceChildren } from "../../utils/dom.js";

if (requireRole(["student", "admin", "administrator"], "/pages/auth/login.html")) {
  const list = document.querySelector("#my-post-list");
  const user = getSavedUser();
  const load = async () => {
    replaceChildren(list, createLoader());
    try {
      const result = await getPosts();
      const allPosts = Array.isArray(result) ? result : result.items || result.data || [];
      const mine = allPosts.filter((post) =>
        (user.id && String(post.authorId) === String(user.id)) ||
        (user.email && String(post.authorEmail).toLowerCase() === String(user.email).toLowerCase())
      );
      if (!mine.length) {
        replaceChildren(list, createEmptyState("You have no forum posts in the available post list."));
        return;
      }
      const rows = mine.map((post) => {
        const card = createElement("article", "card");
        const body = createElement("div", "card__body");
        body.append(createElement("h2", "", post.title || "Untitled discussion"));
        const actions = createElement("div", "admin-actions");
        const view = createElement("a", "button button--secondary", "View post");
        view.href = `/pages/forum/post-details.html?id=${encodeURIComponent(post.id)}`;
        const edit = createElement("a", "button button--primary", "Edit post");
        edit.href = `/pages/forum/edit-post.html?id=${encodeURIComponent(post.id)}`;
        actions.append(view, edit);
        body.append(actions);
        card.append(body);
        return card;
      });
      replaceChildren(list, ...rows);
    } catch (error) {
      replaceChildren(list, createErrorState(error.message, "Try again", load));
    }
  };
  if (list) load();
}
