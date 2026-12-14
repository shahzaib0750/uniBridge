import { getPosts, createPost, getPostComments, createPostComment } from "../../services/forum.service.js";
import { getSavedUser, isAuthenticated } from "../../services/auth.service.js";
import { demoPosts } from "../../data/demo-data.js";
import { demoNotice, getDemoPosts, isDemoMode, loadRealOrDemo, makeAvatar, readDemoState, writeDemoState } from "../../data/demo-utils.js";
import { createLoader } from "../../components/loader.js";
import { createErrorState, createEmptyState } from "../../components/states.js";
import { replaceChildren, createElement, setBusy } from "../../utils/dom.js";
import { showToast } from "../../components/toast.js";

const list = document.querySelector("#post-list");
if (list) {
  const load = async () => {
    replaceChildren(list, createLoader());
    const samplePosts = getDemoPosts();
    const result = await loadRealOrDemo(() => getPosts({
      search: document.querySelector("#post-search")?.value,
    }), samplePosts);
    const search = document.querySelector("#post-search")?.value.trim().toLowerCase() || "";
    const category = document.querySelector("#post-category")?.value || "";
    const posts = result.isDemo
      ? result.items.filter((post) =>
        (!search || `${post.title} ${post.content} ${post.authorName} ${post.category}`.toLowerCase().includes(search)) &&
        (!category || post.category === category)
      )
      : result.items.filter((post) => !category || post.category === category);
    if (!posts.length) {
      replaceChildren(list, ...(result.isDemo ? [demoNotice(true, result.error)] : []), createEmptyState("No discussions match the current filters."));
      return;
    }

    const likes = readDemoState("forum-likes", []);
    const cards = posts.map((post) => {
      const card = createElement("article", "card demo-social-card");
      const titleLink = createElement("a");
      titleLink.href = `./post-details.html?id=${encodeURIComponent(post.id)}`;
      titleLink.append(createElement("h2", "", post.title || "Untitled discussion"));
      const person = createElement("div", "demo-person");
      person.append(
        makeAvatar(post.authorName || "Student", post.authorAvatar),
        createElement("div", "", post.authorName || "Student")
      );
      const categoryPill = createElement("span", "demo-kicker", post.category || "General");
      card.append(
        person,
        categoryPill,
        titleLink,
        createElement("p", "demo-social-card__copy", post.content || ""),
        createElement("p", "demo-card__meta", `${post.date ? new Intl.DateTimeFormat("en", { dateStyle: "medium" }).format(new Date(post.date)) : "Recent"} · ${post.comments || 0} comments`)
      );
      const actions = createElement("div", "demo-actions");
      const view = createElement("a", "button button--secondary", "View discussion");
      view.href = titleLink.href;
      actions.append(view);
      if (result.isDemo) {
        const liked = likes.includes(post.id);
        const like = createElement("button", `button ${liked ? "button--primary" : "button--secondary"}`, `${liked ? "Liked" : "Like"} (demo) · ${Number(post.likes || 0) + (liked ? 1 : 0)}`);
        like.type = "button";
        like.addEventListener("click", () => {
          const current = readDemoState("forum-likes", []);
          const next = current.includes(post.id) ? current.filter((id) => id !== post.id) : [...current, post.id];
          writeDemoState("forum-likes", next);
          like.classList.toggle("button--primary", next.includes(post.id));
          like.classList.toggle("button--secondary", !next.includes(post.id));
          like.textContent = `${next.includes(post.id) ? "Liked" : "Like"} (demo) · ${Number(post.likes || 0) + (next.includes(post.id) ? 1 : 0)}`;
        });
        actions.append(like);
      }
      card.append(actions);
      return card;
    });
    replaceChildren(list, ...(result.isDemo ? [demoNotice(true, result.error)] : []), ...cards);
  };
  document.querySelector("#post-search")?.addEventListener("input", load);
  document.querySelector("#post-category")?.addEventListener("change", load);
  load();
}

const detail = document.querySelector("#post-detail");
if (detail) {
  const id = new URLSearchParams(window.location.search).get("id");
  const demoPost = getDemoPosts().find((post) => String(post.id) === id);
  const load = async () => {
    replaceChildren(detail, createLoader());
    if (!id) {
      replaceChildren(detail, createErrorState("The post identifier is missing."));
      return;
    }
    let post;
    let commentItems = [];
    let isDemo = Boolean(demoPost);
    let error = null;
    if (demoPost) {
      post = demoPost;
      commentItems = readDemoState(`forum-comments-${id}`, demoPost.commentItems);
    } else {
      try {
        const [postsResult, comments] = await Promise.all([getPosts(), getPostComments(id)]);
        const posts = Array.isArray(postsResult) ? postsResult : postsResult.items || postsResult.data || [];
        post = posts.find((item) => String(item.id) === id);
        commentItems = Array.isArray(comments) ? comments : comments.items || comments.data || [];
      } catch (requestError) {
        error = requestError;
      }
    }
    if (!post) {
      replaceChildren(detail, createErrorState(error?.message || "The discussion could not be found."));
      return;
    }
    const title = document.querySelector("#post-title");
    if (title) title.textContent = post.title || "Discussion";
    const body = [
      ...(isDemo ? [demoNotice(true, error)] : []),
      createElement("span", "demo-kicker", post.category || "General"),
      createElement("p", "post-meta", `${post.authorName || "Student"} · ${post.date ? new Intl.DateTimeFormat("en", { dateStyle: "medium" }).format(new Date(post.date)) : "Recent"}`),
      createElement("p", "demo-social-card__copy", post.content || ""),
    ];
    const commentsHeading = createElement("h2", "", "Discussion replies");
    const commentList = createElement("div", "comment-list");
    if (!commentItems.length) commentList.append(createElement("p", "", "No comments yet."));
    commentItems.forEach((comment) => {
      const row = createElement("article", "comment-row");
      row.append(
        createElement("strong", "", comment.authorName || "Student"),
        createElement("p", "", comment.content || "")
      );
      commentList.append(row);
    });
    replaceChildren(detail, ...body, commentsHeading, commentList);

    const form = document.querySelector("#comment-form");
    if (form) {
      form.hidden = !isAuthenticated();
      form.onsubmit = async (event) => {
        event.preventDefault();
        if (!isAuthenticated()) return;
        const submit = form.querySelector("[type='submit']");
        setBusy(submit, true);
        try {
          if (isDemo) {
            const comments = readDemoState(`forum-comments-${id}`, demoPost.commentItems);
            writeDemoState(`forum-comments-${id}`, [
              ...comments,
              { authorName: getSavedUser()?.fullName || "You (demo)", content: form.elements.comment.value.trim() },
            ]);
            form.reset();
            showToast("Demo reply saved in this browser only.", "success");
            await load();
          } else {
            await createPostComment(id, { content: form.elements.comment.value.trim() });
            form.reset();
            showToast("Comment added.", "success");
            await load();
          }
        } catch (requestError) {
          showToast(requestError.message, "error");
        } finally {
          setBusy(submit, false);
        }
      };
    }
  };
  load();
}

const createForm = document.querySelector("#create-post-form");
function saveDemoPost() {
  const title = createForm.elements.title.value.trim();
  const content = createForm.elements.content.value.trim();
  if (!title || !content) {
    createForm.reportValidity();
    return;
  }
  const user = getSavedUser();
  const added = readDemoState("forum-added-posts", []);
  writeDemoState("forum-added-posts", [{
    id: `demo-post-local-${Date.now()}`,
    title,
    category: createForm.elements.category.value,
    content,
    authorName: user?.fullName || "You (demo)",
    authorId: user?.id || "demo-viewer",
    authorAvatar: demoPosts[0].authorAvatar,
    date: new Date().toISOString(),
    likes: 0,
    comments: 0,
    commentItems: [],
    isDemo: true,
  }, ...added]);
  showToast("Demo post saved in this browser only.", "success");
  window.location.assign("/pages/forum/my-posts.html");
}

if (createForm) {
  const demoSubmit = createElement("button", "button button--secondary", "Create demo post");
  demoSubmit.type = "button";
  demoSubmit.addEventListener("click", () => {
    if (!isAuthenticated()) {
      showToast("Sign in to create a discussion.", "error");
      return;
    }
    saveDemoPost();
  });
  createForm.append(demoSubmit);
}

createForm?.addEventListener("submit", async (event) => {
  event.preventDefault();
  if (isDemoMode()) {
    saveDemoPost();
    return;
  }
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
