import { requireRole } from "../../services/auth.service.js";
import { getAdminUsers, updateAdminUser } from "../../services/admin.service.js";
import { demoStudents } from "../../data/demo-data.js";
import { demoNotice, loadRealOrDemo, readDemoState, writeDemoState } from "../../data/demo-utils.js";
import { createLoader } from "../../components/loader.js";
import { createErrorState, createEmptyState } from "../../components/states.js";
import { replaceChildren, createElement } from "../../utils/dom.js";
import { showToast } from "../../components/toast.js";

if (requireRole(["admin"], "/pages/auth/login.html")) {
  const list = document.querySelector("#user-list");
  const load = async () => {
    const stateRow = (state) => {
      const row = createElement("tr");
      const cell = createElement("td");
      cell.colSpan = 5;
      cell.append(state);
      row.append(cell);
      return row;
    };
    replaceChildren(list, stateRow(createLoader()));
    const result = await loadRealOrDemo(getAdminUsers, demoStudents.map((student) => ({ ...student, role: "student", status: "active" })));
    try {
      const users = result.isDemo ? readDemoState("admin-users", result.items) : result.items;
      if (!users.length) {
        replaceChildren(list, stateRow(createEmptyState("No users are available.")));
        return;
      }
      const rows = users.map((user) => {
        const row = createElement("tr");
        const name = createElement("td", "", user.fullName || user.name || "Unknown");
        const email = createElement("td", "", user.email || "");
        const role = createElement("td", "", user.role || "student");
        const status = createElement("td", "", user.status || "active");
        const actions = createElement("td");
        const details = createElement("a", "button button--ghost", "Details");
        details.href = `/pages/admin/user-details.html?id=${encodeURIComponent(user.id)}`;
        const promote = createElement("button", "button button--secondary", result.isDemo ? `${user.role === "admin" ? "Make student" : "Make admin"} (demo)` : user.role === "admin" ? "Make student" : "Make admin");
        promote.type = "button";
        promote.addEventListener("click", async () => {
          if (result.isDemo) {
            const current = readDemoState("admin-users", result.items);
            writeDemoState("admin-users", current.map((item) => item.id === user.id ? { ...item, role: item.role === "admin" ? "student" : "admin" } : item));
            showToast("Demo role updated in this browser only.", "success");
            load();
            return;
          }
          try {
            await updateAdminUser(user.id, { role: user.role === "admin" ? "student" : "admin" });
            showToast("User role updated.", "success");
            load();
          } catch (error) {
            showToast(error.message, "error");
          }
        });
        const toggleStatus = createElement("button", "button button--secondary", result.isDemo ? `${user.status === "inactive" ? "Activate" : "Deactivate"} (demo)` : user.status === "inactive" ? "Activate" : "Deactivate");
        toggleStatus.type = "button";
        toggleStatus.addEventListener("click", async () => {
          if (result.isDemo) {
            const current = readDemoState("admin-users", result.items);
            writeDemoState("admin-users", current.map((item) => item.id === user.id ? { ...item, status: item.status === "inactive" ? "active" : "inactive" } : item));
            showToast("Demo status updated in this browser only.", "success");
            load();
            return;
          }
          try {
            await updateAdminUser(user.id, { status: user.status === "inactive" ? "active" : "inactive" });
            showToast("User status updated.", "success");
            load();
          } catch (error) {
            showToast(error.message, "error");
          }
        });
        actions.append(details, promote, toggleStatus);
        row.append(name, email, role, status, actions);
        return row;
      });
      if (result.isDemo) {
        const noticeRow = stateRow(demoNotice(true, result.error));
        replaceChildren(list, noticeRow, ...rows);
      } else replaceChildren(list, ...rows);
    } catch (error) {
      const row = createElement("tr");
      const cell = createElement("td");
      cell.colSpan = 5;
      cell.append(createErrorState(error.message, "Try again", load));
      row.append(cell);
      replaceChildren(list, row);
    }
  };
  load();
}
