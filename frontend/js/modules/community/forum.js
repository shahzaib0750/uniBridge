import { getPosts, createPost, getPostComments, createPostComment } from "../../services/forum.service.js";
import { getSavedUser, isAuthenticated } from "../../services/auth.service.js";
import { createLoader } from "../../components/loader.js";
import { createErrorState, createEmptyState } from "../../components/states.js";
import { replaceChildren, createElement, setBusy } from "../../utils/dom.js";
import { showToast } from "../../components/toast.js";

const list = document.querySelector("#post-list");
if (list) {
  const load = async () => {
    replaceChildren(list, createLoader());
    try {
      const result = await getPosts({ search: document.querySelector("#post-search")?.value });
      const posts = Array.isArray(result) ? result : result.items || result.data || [];
      if (!posts.length) {
        replaceChildren(list, createEmptyState("No discussions are available."));
        return;
      }
      const links = posts.map((post) => {
        const link = createElement("a", "post-row");
        link.href = `./post-details.html?id=${encodeURIComponent(post.id)}`;
        link.append(
          createElement("h3", "", post.title || "Untitled discussion"),
          createElement("p", "post-meta", `${post.category || "General"} · ${post.authorName || "Unknown author"}`)
        );
        return link;
      });
      replaceChildren(list, ...links);
    } catch (error) {
      replaceChildren(list, createErrorState(error.message, "Try again", load));
    }
  };
  document.querySelector("#post-search")?.addEventListener("input", load);
  load();
}

const detail = document.querySelector("#post-detail");
if (detail) {
  const id = new URLSearchParams(window.location.search).get("id");
  const load = async () => {
    replaceChildren(detail, createLoader());
    if (!id) {
      replaceChildren(detail, createErrorState("The post identifier is missing."));
      return;
    }
    try {
      const [postsResult, comments] = await Promise.all([getPosts(), getPostComments(id)]);
      const posts = Array.isArray(postsResult) ? postsResult : postsResult.items || postsResult.data || [];
      const post = posts.find((item) => String(item.id) === id);
      const commentItems = Array.isArray(comments) ? comments : comments.items || comments.data || [];
      if (!post) {
        replaceChildren(detail, createErrorState("The discussion could not be found in the posts list."));
        return;
      }
      const title = document.querySelector("#post-title");
      if (title) title.textContent = post.title || "Discussion";
      replaceChildren(detail,
        createElement("p", "post-meta", `${post.category || "General"} · ${post.authorName || "Unknown author"}`),
        createElement("p", "", post.content || "")
      );
      const commentList = createElement("div", "comment-list");
      if (!commentItems.length) commentList.append(createElement("p", "", "No comments yet."));
      commentItems.forEach((comment) => {
        const row = createElement("article", "comment-row");
        row.append(
          createElement("strong", "", comment.authorName || "Unknown author"),
          createElement("p", "", comment.content || "")
        );
        commentList.append(row);
      });
      detail.append(commentList);
    } catch (error) {
      replaceChildren(detail, createErrorState(error.message, "Try again", load));
    }
  };

  const form = document.querySelector("#comment-form");
  if (form) {
    form.hidden = !isAuthenticated();
    form.addEventListener("submit", async (event) => {
      event.preventDefault();
      const submit = form.querySelector("[type='submit']");
      setBusy(submit, true);
      try {
        await createPostComment(id, { content: form.elements.comment.value.trim() });
        form.reset();
        showToast("Comment added.", "success");
        load();
      } catch (error) {
        showToast(error.message, "error");
      } finally {
        setBusy(submit, false);
      }
    });
  }
  load();
}

const createForm = document.querySelector("#create-post-form");
createForm?.addEventListener("submit", async (event) => {
  event.preventDefault();
  if (!isAuthenticated()) {
    showToast("Sign in to create a discussion.", "error");
    return;
  }
  const submit = createForm.querySelector("[type='submit']");
  setBusy(submit, true);
  try {
    await createPost({
      title: createForm.elements.title.value.trim(),
      category: createForm.elements.category.value,
      content: createForm.elements.content.value.trim(),
    });
    showToast("Post created.", "success");
    window.location.assign("/pages/forum/my-posts.html");
  } catch (error) {
    showToast(error.message, "error");
  } finally {
    setBusy(submit, false);
  }
});
