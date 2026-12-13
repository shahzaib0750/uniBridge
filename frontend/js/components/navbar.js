export function initNavbar(navbarSelector = "[data-navbar]") {
  document.querySelectorAll(navbarSelector).forEach((navbar) => {
    if (navbar.dataset.navbarInitialized === "true") return;
    navbar.dataset.navbarInitialized = "true";

    const toggle = navbar.querySelector("[data-navbar-toggle]");
    const groups = [...navbar.querySelectorAll("[data-navbar-group]")];

    const closeDropdowns = () => {
      groups.forEach((group) => {
        group.classList.remove("is-open");
        group.querySelector("[data-navbar-dropdown-toggle]")?.setAttribute("aria-expanded", "false");
        const dropdown = group.querySelector("[data-navbar-dropdown]");
        if (dropdown) dropdown.hidden = true;
      });
    };

    const setMobileOpen = (open) => {
      navbar.classList.toggle("is-open", open);
      toggle?.setAttribute("aria-expanded", String(open));
      toggle?.setAttribute("aria-label", open ? "Close navigation menu" : "Open navigation menu");
    };

    groups.forEach((group) => {
      const button = group.querySelector("[data-navbar-dropdown-toggle]");
      const dropdown = group.querySelector("[data-navbar-dropdown]");
      if (!button || !dropdown) return;

      const setOpen = (open) => {
        if (open) {
          groups.forEach((otherGroup) => {
            if (otherGroup === group) return;
            otherGroup.classList.remove("is-open");
            otherGroup.querySelector("[data-navbar-dropdown-toggle]")?.setAttribute("aria-expanded", "false");
            const otherDropdown = otherGroup.querySelector("[data-navbar-dropdown]");
            if (otherDropdown) otherDropdown.hidden = true;
          });
        }

        group.classList.toggle("is-open", open);
        button.setAttribute("aria-expanded", String(open));
        dropdown.hidden = !open;
      };

      button.addEventListener("click", () => setOpen(!group.classList.contains("is-open")));
      button.addEventListener("keydown", (event) => {
        if (event.key !== "ArrowDown" && event.key !== "ArrowUp") return;
        event.preventDefault();
        setOpen(true);
        const links = [...dropdown.querySelectorAll("a")];
        (event.key === "ArrowDown" ? links[0] : links[links.length - 1])?.focus();
      });

      dropdown.addEventListener("keydown", (event) => {
        const links = [...dropdown.querySelectorAll("a")];
        if (!links.length) return;
        const currentIndex = links.indexOf(document.activeElement);
        let nextIndex;

        if (event.key === "ArrowDown") nextIndex = currentIndex < 0 ? 0 : (currentIndex + 1) % links.length;
        else if (event.key === "ArrowUp") {
          nextIndex = currentIndex < 0
            ? links.length - 1
            : (currentIndex - 1 + links.length) % links.length;
        }
        else if (event.key === "Home") nextIndex = 0;
        else if (event.key === "End") nextIndex = links.length - 1;
        else return;

        event.preventDefault();
        links[nextIndex]?.focus();
      });
    });

    navbar.querySelectorAll("a").forEach((link) => {
      link.addEventListener("click", () => {
        closeDropdowns();
        setMobileOpen(false);
      });
    });

    document.addEventListener("click", (event) => {
      const clickedGroup = groups.some((group) => group.contains(event.target));
      if (!clickedGroup) closeDropdowns();
      if (!navbar.contains(event.target)) setMobileOpen(false);
    });

    document.addEventListener("keydown", (event) => {
      if (event.key !== "Escape") return;
      const openGroup = groups.find((group) => group.classList.contains("is-open"));
      const mobileOpen = navbar.classList.contains("is-open");
      if (!openGroup && !mobileOpen) return;
      closeDropdowns();

      if (openGroup) {
        openGroup.querySelector("[data-navbar-dropdown-toggle]")?.focus();
      } else {
        setMobileOpen(false);
        toggle?.focus();
      }
    });

    toggle?.addEventListener("click", () => {
      const open = !navbar.classList.contains("is-open");
      closeDropdowns();
      setMobileOpen(open);
    });
  });
}
