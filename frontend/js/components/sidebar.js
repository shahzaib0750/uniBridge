export function initSidebar(sidebarSelector = "[data-sidebar]", toggleSelector = "[data-sidebar-toggle]") {
  const sidebar = document.querySelector(sidebarSelector);
  const toggle = document.querySelector(toggleSelector);
  if (!sidebar || !toggle) return;

  toggle.addEventListener("click", () => {
    const isOpen = sidebar.classList.toggle("is-open");
    toggle.setAttribute("aria-expanded", String(isOpen));
  });
}
