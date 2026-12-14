import { initSiteShell } from "../components/site-shell.js";

initSiteShell();

const featureDetails = {
  network: {
    number: "01",
    iconPaths: [
      "M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2",
      "M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8",
      "M20 21v-2a4 4 0 0 0-3-3.87",
      "M16 3.13a4 4 0 0 1 0 7.75",
    ],
    title: "Find your network",
    description: "Discover students by department, semester, interests, and skills.",
    details: [
      "Discover students from different departments.",
      "Find students based on semester and academic interests.",
      "Explore other students' skills.",
      "Connect with students who share similar interests.",
      "Use the directory to search by name, narrow results by department or semester, and open student profiles.",
    ],
    links: [{ label: "Explore the student directory", href: "./pages/student/students.html" }],
  },
  mentorship: {
    number: "02",
    iconPaths: [
      "M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8",
      "M4 21a8 8 0 0 1 16 0",
      "M19 3v4",
      "M17 5h4",
    ],
    title: "Learn from seniors",
    description: "Request mentorship and receive practical guidance from experienced students.",
    details: [
      "Discover experienced student mentors.",
      "Explore available mentorship opportunities.",
      "Send mentorship requests.",
      "Receive academic and career guidance.",
      "Manage existing mentorship requests from your mentorship area.",
    ],
    links: [
      { label: "Find a mentor", href: "./pages/mentorship/find-mentor.html" },
      { label: "Manage mentorship requests", href: "./pages/mentorship/my-requests.html" },
    ],
  },
  opportunities: {
    number: "03",
    iconPaths: [
      "m12 3 2.8 5.7 6.2.9-4.5 4.4 1.1 6.2-5.6-3-5.6 3 1.1-6.2L3 9.6l6.2-.9L12 3z",
    ],
    title: "Never miss an opportunity",
    description: "Stay updated on scholarships, internships, events, and announcements.",
    details: [
      "Discover scholarships.",
      "Explore internships.",
      "Find university events.",
      "Review opportunity information.",
      "Stay informed about announcements.",
    ],
    links: [
      { label: "Browse opportunities", href: "./pages/opportunities/opportunities.html" },
      { label: "View campus events", href: "./pages/events/events.html" },
    ],
  },
  forum: {
    number: "04",
    iconPaths: [
      "M21 11.5a8.4 8.4 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.4 8.4 0 0 1-3.8-.9L3 21l1.9-5.7a8.4 8.4 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.4 8.4 0 0 1 3.8-.9h.5a8.5 8.5 0 0 1 8 8v.5z",
      "M8 11h.01",
      "M12 11h.01",
      "M16 11h.01",
    ],
    title: "Join discussions",
    description: "Ask questions, share knowledge, and contribute to a respectful campus forum.",
    details: [
      "Create discussion posts.",
      "Ask academic questions.",
      "Share useful knowledge.",
      "Explore discussions from other students.",
      "Participate in the existing student forum.",
    ],
    links: [{ label: "Visit the student forum", href: "./pages/forum/forum.html" }],
  },
  university: {
    number: "05",
    iconPaths: [
      "m3 9 9-6 9 6",
      "M5 10v10",
      "M9 10v10",
      "M15 10v10",
      "M19 10v10",
      "M3 21h18",
      "M2 9h20",
    ],
    title: "Know your university",
    description: "Find departments, societies, contacts, and essential campus information.",
    details: [
      "Explore university departments.",
      "Discover student societies.",
      "Find university contacts.",
      "Access useful campus information.",
    ],
    links: [
      { label: "Explore departments", href: "./pages/university/departments.html" },
      { label: "View student societies", href: "./pages/university/societies.html" },
      { label: "Find university contacts", href: "./pages/university/contacts.html" },
    ],
  },
  growth: {
    number: "06",
    iconPaths: [
      "M4 19 10 13l4 3 6-8",
      "M15 8h5v5",
    ],
    title: "Move forward together",
    description: "Build meaningful connections that support academic and professional growth.",
    details: [
      "Build academic connections.",
      "Develop professional relationships.",
      "Participate in mentorship and discussions.",
      "Discover opportunities for personal growth.",
    ],
    links: [
      { label: "Explore mentorship", href: "./pages/mentorship/find-mentor.html" },
      { label: "Join discussions", href: "./pages/forum/forum.html" },
    ],
  },
};

function createFeatureDialog() {
  const dialog = document.createElement("dialog");
  dialog.className = "feature-dialog";
  dialog.setAttribute("aria-labelledby", "feature-dialog-title");
  document.body.append(dialog);

  const closeDialog = () => {
    if (!dialog.open || dialog.dataset.closing === "true") return;
    dialog.dataset.closing = "true";
    const duration = window.matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : 180;
    dialog.getAnimations().forEach((animation) => animation.cancel());
    const animation = dialog.animate(
      [
        { opacity: 1, transform: "translateY(0) scale(1)" },
        { opacity: 0, transform: "translateY(8px) scale(0.98)" },
      ],
      { duration, easing: "ease-in", fill: "forwards" }
    );
    animation.onfinish = () => {
      delete dialog.dataset.closing;
      dialog.close();
      animation.cancel();
    };
  };

  dialog.addEventListener("cancel", (event) => {
    event.preventDefault();
    closeDialog();
  });
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && dialog.open) {
      event.preventDefault();
      closeDialog();
    }
  });
  dialog.addEventListener("click", (event) => {
    if (event.target === dialog) closeDialog();
  });

  return { dialog, closeDialog };
}

function showFeatureDetails(feature, dialogParts) {
  const { dialog, closeDialog } = dialogParts;
  const header = document.createElement("header");
  header.className = "feature-dialog__header";

  const icon = document.createElement("span");
  icon.className = "feature-dialog__icon";
  icon.setAttribute("aria-hidden", "true");
  const iconGraphic = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  iconGraphic.setAttribute("viewBox", "0 0 24 24");
  iconGraphic.setAttribute("width", "26");
  iconGraphic.setAttribute("height", "26");
  iconGraphic.setAttribute("fill", "none");
  iconGraphic.setAttribute("stroke", "currentColor");
  iconGraphic.setAttribute("stroke-width", "1.7");
  iconGraphic.setAttribute("stroke-linecap", "round");
  iconGraphic.setAttribute("stroke-linejoin", "round");
  for (const pathData of feature.iconPaths) {
    const path = document.createElementNS("http://www.w3.org/2000/svg", "path");
    path.setAttribute("d", pathData);
    iconGraphic.append(path);
  }
  icon.append(iconGraphic);

  const headingGroup = document.createElement("div");
  const eyebrow = document.createElement("span");
  eyebrow.className = "feature-dialog__eyebrow";
  eyebrow.textContent = `Feature ${feature.number} · UniBridge`;
  const heading = document.createElement("h2");
  heading.id = "feature-dialog-title";
  heading.textContent = feature.title;
  headingGroup.append(eyebrow, heading);

  const closeButton = document.createElement("button");
  closeButton.className = "feature-dialog__close";
  closeButton.type = "button";
  closeButton.setAttribute("aria-label", "Close feature details");
  closeButton.textContent = "\u00d7";
  closeButton.addEventListener("click", closeDialog, { once: true });

  header.append(icon, headingGroup, closeButton);

  const body = document.createElement("div");
  body.className = "feature-dialog__body";
  const description = document.createElement("p");
  description.className = "feature-dialog__description";
  description.textContent = feature.description;
  const list = document.createElement("ul");
  list.className = "feature-dialog__list";
  for (const detail of feature.details) {
    const item = document.createElement("li");
    item.textContent = detail;
    list.append(item);
  }
  body.append(description, list);

  const footer = document.createElement("footer");
  footer.className = "feature-dialog__footer";
  for (const [index, linkData] of feature.links.entries()) {
    const link = document.createElement("a");
    link.className = index === 0 ? "button button--primary" : "button button--secondary";
    link.href = linkData.href;
    link.textContent = linkData.label;
    footer.append(link);
  }

  dialog.replaceChildren(header, body, footer);
  dialog.showModal();
  const duration = window.matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : 220;
  dialog.animate(
    [
      { opacity: 0, transform: "translateY(12px) scale(0.98)" },
      { opacity: 1, transform: "translateY(0) scale(1)" },
    ],
    { duration, easing: "ease-out" }
  );
  closeButton.focus();
}

const featureTriggers = document.querySelectorAll("[data-feature]");
if (featureTriggers.length) {
  const featureDialog = createFeatureDialog();
  featureTriggers.forEach((trigger) => {
    trigger.addEventListener("click", () => {
      const feature = featureDetails[trigger.dataset.feature];
      if (feature) showFeatureDetails(feature, featureDialog);
    });
  });
}
