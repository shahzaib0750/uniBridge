import { getSavedUser, logout } from "../services/auth.service.js";
import { API_ENDPOINTS, apiRequest } from "../services/api.js";
import { createFooter } from "./footer.js";
import { createElement, replaceChildren } from "../utils/dom.js";
import { showToast } from "./toast.js";
import { initNavbar } from "./navbar.js";
import { demoNotifications } from "../data/demo-data.js";
import { isDemoMode, readDemoState, writeDemoState } from "../data/demo-utils.js";

function getDemoModeLink(href) {
  const active = isDemoMode();
  return [active ? "Exit demo mode" : "Try demo mode", `${href}?demo=${active ? "false" : "true"}`, "grid"];
}

const publicNavigation = [
  { label: "Home", href: "/index.html" },
  { label: "About", href: "/pages/about.html" },
  {
    label: "University",
    items: [
      ["Departments", "/pages/university/departments.html"],
      ["Societies", "/pages/university/societies.html"],
      ["Contacts", "/pages/university/contacts.html"],
    ],
  },
  {
    label: "Events",
    items: [
      ["All Events", "/pages/events/events.html"],
      ["Upcoming Events", "/pages/events/upcoming.html"],
    ],
  },
  {
    label: "Opportunities",
    items: [
      ["All Opportunities", "/pages/opportunities/opportunities.html"],
      ["Scholarships", "/pages/opportunities/scholarships.html"],
      ["Internships", "/pages/opportunities/internships.html"],
    ],
  },
  { label: "Forum", href: "/pages/forum/forum.html" },
  { label: isDemoMode() ? "Exit demo mode" : "Try demo", href: `/pages/university/departments.html?demo=${isDemoMode() ? "false" : "true"}` },
  { label: "Messages · Demo", href: "/pages/chat.html" },
];

const studentSections = [
  {
    label: "Workspace",
    links: [
      ["Dashboard", "/pages/student/dashboard.html", "grid"],
      getDemoModeLink("/pages/student/dashboard.html"),
    ],
  },
  {
    label: "Discover",
    links: [
      ["Students", "/pages/student/students.html", "users"],
      ["Mentorship", "/pages/mentorship/find-mentor.html", "message"],
    ],
  },
  {
    label: "Campus",
    links: [
      ["Events", "/pages/events/events.html", "calendar"],
      ["Opportunities", "/pages/opportunities/opportunities.html", "briefcase"],
      ["Community", "/pages/forum/forum.html", "chat"],
      ["Notifications", "#notifications", "bell"],
      ["Messages", "/pages/chat.html", "chat"],
      ["University", "/pages/university/departments.html", "building"],
    ],
  },
  {
    label: "Account",
    links: [
      ["My profile", "/pages/student/profile.html", "user"],
      ["Settings", "/pages/student/edit-profile.html", "settings"],
    ],
  },
];

const adminSections = [
  {
    label: "Workspace",
    links: [
      ["Overview", "/pages/admin/dashboard.html", "grid"],
      getDemoModeLink("/pages/admin/dashboard.html"),
    ],
  },
  {
    label: "Management",
    links: [
      ["Users", "/pages/admin/users.html", "users"],
      ["Events", "/pages/admin/events.html", "calendar"],
      ["Opportunities", "/pages/admin/opportunities.html", "briefcase"],
    ],
  },
  {
    label: "Trust & safety",
    links: [
      ["Moderation", "/pages/admin/moderation.html", "shield"],
      ["Reports", "/pages/admin/reports.html", "flag"],
    ],
  },
];

const iconPaths = {
  grid: ["M3 3h7v7H3z", "M14 3h7v7h-7z", "M14 14h7v7h-7z", "M3 14h7v7H3z"],
  users: ["M16 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2", "M10 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8", "M20 21v-2a4 4 0 0 0-3-3.87", "M16 3.13a4 4 0 0 1 0 7.75"],
  message: ["M21 11.5a8.4 8.4 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.4 8.4 0 0 1-3.8-.9L3 21l1.9-5.7a8.4 8.4 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.4 8.4 0 0 1 3.8-.9h.5a8.5 8.5 0 0 1 8 8z"],
  calendar: ["M8 2v4", "M16 2v4", "M3 10h18", "M5 4h14a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2z"],
  briefcase: ["M3 7h18v13H3z", "M8 7V5a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2", "M3 12h18", "M10 12v2h4v-2"],
  chat: ["M21 15a4 4 0 0 1-4 4H7l-4 3V7a4 4 0 0 1 4-4h10a4 4 0 0 1 4 4z", "M8 10h8", "M8 14h5"],
  building: ["M3 21h18", "M5 21V5l7-3 7 3v16", "M9 9h.01", "M15 9h.01", "M9 13h.01", "M15 13h.01", "M10 21v-4h4v4"],
  user: ["M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2", "M12 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8"],
  settings: ["M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8z", "M19.4 15a1.7 1.7 0 0 0 .34 1.88l.06.06-1.7 2.94-.08-.02a1.7 1.7 0 0 0-1.78.82l-.04.07h-3.4l-.04-.07a1.7 1.7 0 0 0-1.78-.82l-.08.02-1.7-2.94.06-.06A1.7 1.7 0 0 0 9.6 15l-.08-.04v-3.4l.08-.04a1.7 1.7 0 0 0-.34-1.88L9.2 9.58l1.7-2.94.08.02a1.7 1.7 0 0 0 1.78-.82L12.8 5.8h3.4l.04.07a1.7 1.7 0 0 0 1.78.82l.08-.02 1.7 2.94-.06.06A1.7 1.7 0 0 0 19.4 11.5l.08.04v3.4z"],
  shield: ["M12 22s8-4 8-11V5l-8-3-8 3v6c0 7 8 11 8 11z", "m9 12 2 2 4-4"],
  flag: ["M4 22V4", "M4 4c5-4 11 4 16 0v11c-5 4-11-4-16 0"],
  search: ["M11 19a8 8 0 1 0 0-16 8 8 0 0 0 0 16z", "m21 21-4.35-4.35"],
  bell: ["M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9", "M10 21h4"],
  chevron: ["m9 18 6-6-6-6"],
  menu: ["M4 6h16", "M4 12h16", "M4 18h16"],
  panel: ["M4 4h16v16H4z", "M9 4v16", "m15 9-2 3 2 3"],
  logout: ["M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4", "m16 17 5-5-5-5", "M21 12H9"],
};

let navbarInstance = 0;

function isAdmin(user) {
  return ["admin", "administrator", "university_admin", "super_administrator"]
    .includes(String(user?.role || "").toLowerCase());
}

function initials(user) {
  const name = user?.fullName || user?.name || user?.email || "Student";
  return name.trim().split(/\s+/).slice(0, 2).map((part) => part[0]).join("");
}

function icon(name, className = "ui-icon") {
  const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  svg.setAttribute("viewBox", "0 0 24 24");
  svg.setAttribute("aria-hidden", "true");
  svg.setAttribute("class", className);
  (iconPaths[name] || iconPaths.grid).forEach((d) => {
    const path = document.createElementNS("http://www.w3.org/2000/svg", "path");
    path.setAttribute("d", d);
    svg.append(path);
  });
  return svg;
}

function makeLink(label, href, className = "navbar__link") {
  const link = createElement("a", className, label);
  link.href = href;
  return link;
}

function makeNavigationLink(label, href, className = "navbar__link") {
  const link = makeLink(label, href, className);
  if (new URL(href, window.location.origin).pathname === window.location.pathname) {
    link.classList.add("is-active");
    link.setAttribute("aria-current", "page");
  }
  return link;
}

function sidebarLinkIsActive(label, href) {
  const path = window.location.pathname;
  if (new URL(href, window.location.origin).pathname === path) return true;
  if (label === "Students") return path.startsWith("/pages/student/student");
  if (label === "Mentorship") return path.includes("/mentorship/") || path.endsWith("/student/mentorship.html");
  if (label === "Events") return path.startsWith("/pages/events/");
  if (label === "Opportunities") return path.startsWith("/pages/opportunities/");
  if (label === "Community") return path.startsWith("/pages/forum/");
  if (label === "Messages") return path === "/pages/chat.html";
  if (label === "University") return path.startsWith("/pages/university/");
  if (label === "My profile") return path === "/pages/student/profile.html";
  if (label === "Settings") {
    return path === "/pages/student/edit-profile.html";
  }
  if (label === "Moderation") return path.endsWith("/admin/moderation.html");
  if (label === "Reports") return path.endsWith("/admin/reports.html");
  if (label === "Users") return path.endsWith("/admin/users.html") || path.endsWith("/admin/user-details.html");
  return false;
}

function createDropdown(label, items) {
  const instance = ++navbarInstance;
  const menuId = `navbar-menu-${instance}`;
  const group = createElement("div", "navbar__group");
  group.dataset.navbarGroup = "";

  const toggle = createElement("button", "navbar__link navbar__dropdown-toggle", label);
  toggle.type = "button";
  toggle.id = `${menuId}-toggle`;
  toggle.setAttribute("aria-expanded", "false");
  toggle.setAttribute("aria-controls", menuId);
  toggle.dataset.navbarDropdownToggle = "";
  toggle.append(createElement("span", "navbar__chevron"));

  const dropdown = createElement("ul", "navbar__dropdown");
  dropdown.id = menuId;
  dropdown.setAttribute("aria-labelledby", toggle.id);
  dropdown.dataset.navbarDropdown = "";
  dropdown.hidden = true;

  let isActive = false;
  items.forEach(([itemLabel, href]) => {
    const item = createElement("li", "navbar__dropdown-item");
    const link = makeNavigationLink(itemLabel, href, "navbar__dropdown-link");
    if (link.classList.contains("is-active")) isActive = true;
    item.append(link);
    dropdown.append(item);
  });

  if (isActive) group.classList.add("is-active");
  group.append(toggle, dropdown);
  return group;
}

function createHeader(user) {
  const header = createElement("header", "navbar");
  header.dataset.navbar = "";
  const inner = createElement("div", "navbar__inner");
  const brand = createElement("a", "navbar__brand");
  brand.href = "/index.html";
  brand.setAttribute("aria-label", "UniBridge home");
  brand.append(createElement("span", "navbar__brand-mark", "UB"), document.createTextNode("UniBridge"));

  const links = createElement("nav", "navbar__links");
  links.setAttribute("aria-label", "Primary navigation");
  links.id = `primary-navigation-${++navbarInstance}`;
  const actions = createElement("div", "navbar__actions");
  const roleNavigation = isAdmin(user)
    ? [{ label: "Admin", items: adminSections.flatMap((section) => section.links.map(([label, href]) => [label, href])) }]
    : user
      ? [{ label: "Workspace", items: studentSections.flatMap((section) => section.links.map(([label, href]) => [label, href])) }]
      : [];
  const items = [publicNavigation[0], ...roleNavigation, ...publicNavigation.slice(1)];

  items.forEach((item) => {
    if (item.items) links.append(createDropdown(item.label, item.items));
    else links.append(makeNavigationLink(item.label, item.href));
  });

  if (user) {
    const signOut = createElement("button", "button button--ghost", "Sign out");
    signOut.type = "button";
    signOut.addEventListener("click", signOutUser);
    actions.append(signOut);
  } else {
    actions.append(
      makeLink("Sign in", "/pages/auth/login.html", "button button--ghost"),
      makeLink("Register", "/pages/auth/register.html", "button button--primary")
    );
  }

  const toggle = createElement("button", "button button--secondary navbar__toggle", "Menu");
  toggle.type = "button";
  toggle.dataset.navbarToggle = "";
  toggle.setAttribute("aria-expanded", "false");
  toggle.setAttribute("aria-label", "Open navigation menu");
  toggle.setAttribute("aria-controls", links.id);
  const toggleIcon = createElement("span", "navbar__toggle-icon");
  toggleIcon.setAttribute("aria-hidden", "true");
  toggleIcon.append(createElement("span"), createElement("span"), createElement("span"));
  toggle.prepend(toggleIcon);
  inner.append(brand, links, actions, toggle);
  header.append(inner);
  return header;
}

function createSidebar(user) {
  const sidebar = createElement("aside", "sidebar");
  sidebar.dataset.sidebar = "";
  const brand = createElement("a", "sidebar__brand");
  brand.href = isAdmin(user) ? "/pages/admin/dashboard.html" : "/pages/student/dashboard.html";
  brand.setAttribute("aria-label", "UniBridge dashboard");
  brand.append(
    createElement("span", "navbar__brand-mark", "UB"),
    createElement("span", "sidebar__brand-label", "UniBridge")
  );
  sidebar.append(brand);

  const nav = createElement("nav", "sidebar__nav");
  nav.setAttribute("aria-label", isAdmin(user) ? "Administrator navigation" : "Student navigation");
  (isAdmin(user) ? adminSections : studentSections).forEach((section) => {
    const heading = createElement("p", "sidebar__section-label", section.label);
    nav.append(heading);
    section.links.forEach(([label, href, iconName]) => {
      const link = makeNavigationLink(label, href, "sidebar__link");
      if (sidebarLinkIsActive(label, href)) {
        link.classList.add("is-active");
        link.setAttribute("aria-current", "page");
      }
      link.title = label;
      link.replaceChildren(icon(iconName), createElement("span", "sidebar__label", label));
      if (label === "Notifications") {
        link.addEventListener("click", (event) => {
          event.preventDefault();
          event.stopPropagation();
          document.dispatchEvent(new Event("unibridge:open-notifications"));
        });
      }
      nav.append(link);
    });
  });
  sidebar.append(nav);

  const footer = createElement("div", "sidebar__footer");
  const collapse = createElement("button", "sidebar__collapse");
  collapse.type = "button";
  collapse.setAttribute("aria-label", "Collapse sidebar");
  collapse.append(icon("panel"), createElement("span", "sidebar__collapse-label", "Collapse sidebar"));
  collapse.addEventListener("click", () => {
    const shell = sidebar.closest(".app-shell");
    const collapsed = shell.classList.toggle("is-collapsed");
    collapse.setAttribute("aria-label", collapsed ? "Expand sidebar" : "Collapse sidebar");
    collapse.title = collapsed ? "Expand sidebar" : "Collapse sidebar";
  });

  const signOut = createElement("button", "sidebar__collapse sidebar__signout");
  signOut.type = "button";
  signOut.addEventListener("click", signOutUser);
  signOut.append(icon("logout"), createElement("span", "sidebar__signout-label", "Sign out"));
  footer.append(collapse, signOut);
  sidebar.append(footer);
  return sidebar;
}

function buildSearchBox(user) {
  const wrapper = createElement("div", "app-topbar__search");
  const input = createElement("input");
  input.type = "search";
  input.placeholder = "Search UniBridge";
  input.setAttribute("aria-label", "Search pages");
  input.setAttribute("aria-controls", "global-search-results");
  input.setAttribute("aria-expanded", "false");
  const results = createElement("div", "topbar-menu global-search-results");
  results.id = "global-search-results";
  results.hidden = true;

  const searchItems = [...(isAdmin(user) ? adminSections : studentSections)].flatMap((section) =>
    section.links.map(([label, href]) => ({ label, href }))
  );
  publicNavigation.forEach((item) => {
    if (item.href) searchItems.push({ label: item.label, href: item.href });
    item.items?.forEach(([label, href]) => searchItems.push({ label, href }));
  });
  const seenPaths = new Set();
  const uniqueSearchItems = searchItems.filter(({ href }) => {
    if (href.startsWith("#")) return false;
    const url = new URL(href, window.location.origin);
    const path = `${url.pathname}${url.hash}`;
    if (seenPaths.has(path)) return false;
    seenPaths.add(path);
    return true;
  });

  const updateResults = () => {
    const query = input.value.trim().toLowerCase();
    const matching = query
      ? uniqueSearchItems.filter((item) => item.label.toLowerCase().includes(query)).slice(0, 6)
      : [];
    replaceChildren(results, ...matching.map(({ label, href }) => {
      const link = makeLink(label, href, "topbar-menu__link");
      link.addEventListener("click", () => {
        results.hidden = true;
        input.setAttribute("aria-expanded", "false");
      });
      return link;
    }));
    results.hidden = matching.length === 0;
    input.setAttribute("aria-expanded", String(!results.hidden));
  };

  input.addEventListener("input", updateResults);
  input.addEventListener("keydown", (event) => {
    if (event.key === "Escape") {
      results.hidden = true;
      input.setAttribute("aria-expanded", "false");
      input.blur();
    } else if (event.key === "Enter") {
      const firstLink = results.querySelector("a");
      if (firstLink) window.location.assign(firstLink.href);
    }
  });
  wrapper.append(icon("search"), input, results);
  return wrapper;
}

function createNotificationControl() {
  const wrapper = createElement("div", "topbar-profile notification-control");
  const button = createElement("button", "topbar-action");
  button.type = "button";
  button.setAttribute("aria-label", "Notifications");
  button.setAttribute("aria-expanded", "false");
  button.setAttribute("aria-controls", "notification-panel");
  button.append(icon("bell"));
  const dot = createElement("span", "notification-dot");
  dot.hidden = true;
  dot.setAttribute("aria-hidden", "true");
  button.append(dot);

  const panel = createElement("section", "notification-panel");
  panel.id = "notification-panel";
  panel.setAttribute("aria-label", "Notifications");
  panel.hidden = true;
  const panelHeader = createElement("div", "notification-panel__header");
  panelHeader.append(createElement("span", "", "Notifications"));
  const markAll = createElement("button", "button button--ghost", "Mark all read");
  markAll.type = "button";
  markAll.addEventListener("click", async () => {
    if (showingDemo) {
      writeDemoState("read-notifications", demoNotifications.map((item) => item.id));
      dot.hidden = true;
      loadNotifications();
      return;
    }
    try {
      await apiRequest(API_ENDPOINTS.notifications.readAll, { method: "PATCH" });
      dot.hidden = true;
      loadNotifications();
    } catch (error) {
      showToast(error.message, "error");
    }
  });
  panelHeader.append(markAll);
  const body = createElement("div", "notification-panel__body");
  panel.append(panelHeader, body);
  let showingDemo = false;

  async function loadNotifications() {
    replaceChildren(body, createElement("p", "notification-panel__empty", "Loading notifications…"));
    if (isDemoMode()) {
      showingDemo = true;
      renderItems(demoNotifications);
      return;
    }
    try {
      const result = await apiRequest(API_ENDPOINTS.notifications.list);
      const items = result?.items || [];
      showingDemo = items.length === 0;
      renderItems(showingDemo ? demoNotifications : items);
    } catch (error) {
      showingDemo = true;
      renderItems(demoNotifications, error);
    }
  }

  function renderItems(sourceItems, error = null) {
      const readIds = readDemoState("read-notifications", []);
      const items = showingDemo
        ? sourceItems.map((item) => ({ ...item, is_read: item.is_read || readIds.includes(item.id) }))
        : sourceItems;
      replaceChildren(body);
      if (showingDemo) {
        const notice = createElement("p", "demo-notice", error
          ? `Demo notifications · Live notifications unavailable (${error.message}).`
          : "Demo notifications · Sample alerts only.");
        body.append(notice);
      }
      if (!items.length) {
        replaceChildren(body, createElement("p", "notification-panel__empty", "You’re all caught up."));
        return;
      }
      body.append(...items.slice(0, 8).map((item) => {
        const row = createElement("button", "notification-item");
        row.type = "button";
        row.append(
          createElement("span", "notification-item__title", item.title || "Notification"),
          createElement("span", "notification-item__copy", `${item.message || ""}${item.date ? ` · ${new Intl.DateTimeFormat("en", { dateStyle: "medium" }).format(new Date(item.date))}` : ""}`)
        );
        if (item.is_read !== true && item.is_read !== "true") row.classList.add("is-unread");
        row.addEventListener("click", async () => {
          if (showingDemo) {
            const updated = [...new Set([...readDemoState("read-notifications", []), item.id])];
            writeDemoState("read-notifications", updated);
            row.classList.remove("is-unread");
            row.classList.add("is-read");
            await updateUnreadCount();
            if (item.href) window.location.assign(item.href);
            return;
          }
          if (item.id) {
            try {
              await apiRequest(`${API_ENDPOINTS.notifications.list}/${encodeURIComponent(item.id)}/read`, {
                method: "PATCH",
              });
              row.classList.remove("is-unread");
              await updateUnreadCount();
            } catch (error) {
              showToast(error.message, "error");
            }
          }
        });
        return row;
      }));
  }

  async function updateUnreadCount() {
    if (isDemoMode()) {
      const readIds = readDemoState("read-notifications", []);
      dot.hidden = demoNotifications.every((item) => item.is_read || readIds.includes(item.id));
      return;
    }
    try {
      const result = await apiRequest(API_ENDPOINTS.notifications.unreadCount);
      dot.hidden = Number(result?.count || 0) <= 0;
    } catch (error) {
      const readIds = readDemoState("read-notifications", []);
      dot.hidden = demoNotifications.every((item) => item.is_read || readIds.includes(item.id));
    }
  }

  button.addEventListener("click", () => {
    const open = panel.hidden;
    panel.hidden = !open;
    button.setAttribute("aria-expanded", String(open));
    if (open) loadNotifications();
  });
  document.addEventListener("unibridge:open-notifications", () => {
    panel.hidden = false;
    button.setAttribute("aria-expanded", "true");
    loadNotifications();
  });
  document.addEventListener("click", (event) => {
    if (wrapper.contains(event.target)) return;
    panel.hidden = true;
    button.setAttribute("aria-expanded", "false");
  });
  wrapper.append(button, panel);
  updateUnreadCount();
  return wrapper;
}

function createProfileControl(user) {
  const wrapper = createElement("div", "topbar-profile");
  const button = createElement("button", "topbar-profile__toggle");
  button.type = "button";
  button.setAttribute("aria-label", "Open account menu");
  button.setAttribute("aria-expanded", "false");
  button.setAttribute("aria-controls", "profile-menu");
  button.append(
    createElement("span", "user-avatar", initials(user)),
    createElement("span", "topbar-profile__text")
  );
  const text = button.querySelector(".topbar-profile__text");
  text.append(
    createElement("span", "topbar-profile__name", user?.fullName || user?.name || "Your account"),
    createElement("span", "topbar-profile__role", String(user?.role || "member").replaceAll("_", " "))
  );
  button.append(icon("chevron", "ui-icon topbar-profile__chevron"));

  const menu = createElement("div", "topbar-menu");
  menu.id = "profile-menu";
  menu.hidden = true;
  const profileLink = makeLink(isAdmin(user) ? "Admin overview" : "My profile", isAdmin(user) ? "/pages/admin/dashboard.html" : "/pages/student/profile.html", "topbar-menu__link");
  profileLink.prepend(icon("user"));
  const signOut = createElement("button", "topbar-menu__link", "Sign out");
  signOut.type = "button";
  signOut.prepend(icon("logout"));
  signOut.addEventListener("click", signOutUser);
  menu.append(profileLink);
  if (!isAdmin(user)) {
    const editLink = makeLink("Edit profile", "/pages/student/edit-profile.html", "topbar-menu__link");
    editLink.prepend(icon("settings"));
    menu.append(editLink);
  }
  menu.append(signOut);

  button.addEventListener("click", () => {
    const open = menu.hidden;
    menu.hidden = !open;
    button.setAttribute("aria-expanded", String(open));
  });
  document.addEventListener("click", (event) => {
    if (wrapper.contains(event.target)) return;
    menu.hidden = true;
    button.setAttribute("aria-expanded", "false");
  });
  wrapper.append(button, menu);
  return wrapper;
}

function createTopbar(user) {
  const header = createElement("header", "app-topbar");
  const menu = createElement("button", "app-topbar__menu");
  menu.type = "button";
  menu.setAttribute("aria-label", "Open navigation");
  menu.setAttribute("aria-expanded", "false");
  menu.append(icon("menu"));
  const context = createElement("div", "app-topbar__context");
  const pageTitle = document.title.split("|")[0].trim();
  context.append(
    createElement("span", "app-topbar__eyebrow", isAdmin(user) ? "Administration" : "Campus workspace"),
    createElement("span", "app-topbar__title", pageTitle || "UniBridge")
  );

  const actions = createElement("div", "app-topbar__actions");
  actions.append(createNotificationControl(), createProfileControl(user));
  header.append(menu, context, buildSearchBox(user), actions);

  const shell = document.querySelector(".app-shell");
  const sidebar = shell?.querySelector("[data-sidebar]");
  const backdrop = createElement("button", "sidebar-backdrop");
  backdrop.type = "button";
  backdrop.setAttribute("aria-label", "Close navigation");
  const setOpen = (open) => {
    sidebar?.classList.toggle("is-open", open);
    shell?.classList.toggle("is-sidebar-open", open);
    menu.setAttribute("aria-expanded", String(open));
    menu.setAttribute("aria-label", open ? "Close navigation" : "Open navigation");
  };
  menu.addEventListener("click", () => setOpen(!sidebar?.classList.contains("is-open")));
  backdrop.addEventListener("click", () => setOpen(false));
  sidebar?.querySelectorAll(".sidebar__link").forEach((link) => link.addEventListener("click", () => setOpen(false)));
  document.addEventListener("keydown", (event) => {
    if (event.key !== "Escape") return;
    setOpen(false);
    header.querySelectorAll(".topbar-menu, .notification-panel, .global-search-results").forEach((menuPanel) => {
      menuPanel.hidden = true;
    });
    header.querySelectorAll("[aria-expanded='true']").forEach((control) => {
      control.setAttribute("aria-expanded", "false");
    });
  });
  shell?.append(backdrop);
  return header;
}

async function signOutUser() {
  try {
    await logout();
    window.location.assign("/index.html");
  } catch (error) {
    showToast(error.message, "error");
  }
}

function initApplicationShell(user) {
  const shell = document.querySelector(".app-shell");
  if (!shell) return;
  const sidebar = shell.querySelector(".sidebar");
  if (sidebar) sidebar.replaceWith(createSidebar(user));
  const main = shell.querySelector(".app-main");
  if (!main) return;

  const oldToggle = main.querySelector("[data-sidebar-toggle]");
  oldToggle?.remove();
  const content = createElement("div", "app-content");
  while (main.firstChild) content.append(main.firstChild);
  main.append(content);
  main.prepend(createTopbar(user));
}

export function initSiteShell() {
  const user = getSavedUser();
  document.querySelectorAll("[data-site-header]:not(.navbar)").forEach((mount) => mount.replaceWith(createHeader(user)));
  document.querySelectorAll(".navbar").forEach((header) => header.replaceWith(createHeader(user)));
  document.querySelectorAll("[data-site-footer], #site-footer").forEach((mount) => mount.replaceWith(createFooter()));

  if (!document.querySelector(".footer")) document.body.append(createFooter());

  initApplicationShell(user);
  initNavbar();
}
