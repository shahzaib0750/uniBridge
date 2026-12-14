import { requireRole, getSavedUser } from "../../services/auth.service.js";
import { getMyProfile } from "../../services/student.service.js";
import { getMentorshipRequests } from "../../services/mentorship.service.js";
import { getEvents } from "../../services/event.service.js";
import { getOpportunities } from "../../services/opportunity.service.js";
import { getPosts } from "../../services/forum.service.js";
import { demoEvents, demoMentorshipRequests, demoOpportunities, demoPosts, demoStudents, formatDemoDate } from "../../data/demo-data.js";
import { demoNotice, isDemoMode, loadRealOrDemo, readDemoState } from "../../data/demo-utils.js";
import { createElement, replaceChildren } from "../../utils/dom.js";

if (requireRole(["student"], "/pages/auth/login.html")) {
  const user = getSavedUser();
  document.querySelector("#welcome-name").textContent = user?.fullName || "Student";

  const load = async () => {
    const containers = ["profile-summary", "upcoming-events", "latest-opportunities", "mentorship-requests", "recent-discussions"];
    const [events, opportunities, requests, posts] = await Promise.all([
      loadRealOrDemo(getEvents, demoEvents),
      loadRealOrDemo(getOpportunities, demoOpportunities),
      loadRealOrDemo(getMentorshipRequests, demoMentorshipRequests),
      loadRealOrDemo(getPosts, demoPosts),
    ]);

    let profile;
    let profileDemo = false;
    let profileError = null;
    try {
      if (isDemoMode()) throw new Error("Demo mode is enabled.");
      profile = await getMyProfile();
      if (!profile || !profile.department) throw new Error("No student profile is available yet.");
    } catch (error) {
      profile = demoStudents[0];
      profileDemo = true;
      profileError = error;
    }

    const profileCard = document.querySelector(`#${containers[0]}`);
    replaceChildren(profileCard,
      ...(profileDemo ? [demoNotice(true, profileError)] : []),
      createElement("strong", "", profile.fullName || profile.name || user?.fullName || "Student"),
      createElement("p", "student-card__meta", `${profile.department || "Department unavailable"} · Semester ${profile.semester || "-"}`),
      createElement("p", "", (profile.interests || []).join(" · ") || profile.bio || "")
    );

    const records = [
      [events, "upcoming-events", (item) => `${item.title} · ${formatDemoDate(item.date)}`, "../events/events.html"],
      [opportunities, "latest-opportunities", (item) => `${item.title} · ${item.organization}`, "../opportunities/opportunities.html"],
      [{ ...requests, items: requests.isDemo ? readDemoState("mentorship-requests", requests.items) : requests.items }, "mentorship-requests", (item) => `${item.otherStudentName || item.studentName} · ${item.status}`, "./mentorship.html"],
      [posts, "recent-discussions", (item) => item.title, "../forum/forum.html"],
    ];
    records.forEach(([result, id, label, href]) => {
      const container = document.querySelector(`#${id}`);
      const items = id === "upcoming-events"
        ? result.items.filter((item) => new Date(item.date) >= new Date())
        : result.items;
      const children = [];
      if (result.isDemo) children.push(demoNotice(true, result.error));
      children.push(...items.slice(0, 3).map((item) => {
        const link = createElement("a", "demo-dashboard-link", label(item));
        link.href = href;
        return link;
      }));
      if (!items.length) children.push(createElement("p", "demo-muted", "No records are available."));
      replaceChildren(container, ...children);
    });
  };

  load();
}
