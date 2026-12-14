import { demoPosts } from "./demo-data.js";

export function normalizeItems(result) {
  return Array.isArray(result) ? result : result?.items || result?.data || [];
}

export function isDemoMode() {
  const requestedMode = new URLSearchParams(window.location.search).get("demo");
  if (requestedMode === "true") sessionStorage.setItem("unibridge-demo-mode", "true");
  if (requestedMode === "false") sessionStorage.removeItem("unibridge-demo-mode");
  return sessionStorage.getItem("unibridge-demo-mode") === "true";
}

export function getDemoPosts() {
  const overrides = readDemoState("forum-post-overrides", {});
  const added = readDemoState("forum-added-posts", []);
  return [
    ...added,
    ...demoPosts.map((post) => ({ ...post, ...overrides[post.id] })),
  ];
}

export async function loadRealOrDemo(loader, demoItems) {
  if (isDemoMode()) return { items: demoItems, isDemo: true, error: null };
  try {
    const result = await loader();
    const items = normalizeItems(result);
    return items.length ? { items, isDemo: false, error: null } : { items: demoItems, isDemo: true, error: null };
  } catch (error) {
    return { items: demoItems, isDemo: true, error };
  }
}

export function demoNotice(isDemo, error = null) {
  if (!isDemo) return null;
  const notice = document.createElement("p");
  notice.className = "demo-notice";
  notice.setAttribute("role", "note");
  if (isDemoMode()) {
    notice.textContent = "Demo mode · Sample content. Interactions stay in this browser.";
  } else {
    notice.textContent = error
      ? `Demo content · The live service is unavailable (${error.message}). Actions here stay in this browser.`
      : "Demo content · Sample information only. Interactions stay in this browser and are not sent to the university.";
  }
  return notice;
}

export function readDemoState(key, fallback) {
  try {
    const stored = localStorage.getItem(`unibridge-demo-${key}`);
    return stored ? JSON.parse(stored) : fallback;
  } catch {
    return fallback;
  }
}

export function writeDemoState(key, value) {
  try {
    localStorage.setItem(`unibridge-demo-${key}`, JSON.stringify(value));
  } catch {
    // Demo state remains usable for the current page if browser storage is unavailable.
  }
  return value;
}

export function makeAvatar(name, image, className = "demo-avatar") {
  const avatar = document.createElement("span");
  avatar.className = className;
  avatar.setAttribute("aria-label", name);
  if (image) {
    const photo = document.createElement("img");
    photo.src = image;
    photo.alt = "";
    photo.loading = "lazy";
    photo.referrerPolicy = "no-referrer";
    photo.addEventListener("error", () => {
      photo.remove();
      avatar.textContent = String(name || "Student").split(/\s+/).slice(0, 2).map((part) => part[0]).join("").toUpperCase();
    }, { once: true });
    avatar.append(photo);
  } else {
    avatar.textContent = String(name || "Student").split(/\s+/).slice(0, 2).map((part) => part[0]).join("").toUpperCase();
  }
  return avatar;
}
