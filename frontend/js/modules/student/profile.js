import { requireRole } from "../../services/auth.service.js";
import { getMyProfile, updateMyProfile } from "../../services/student.service.js";
import { demoStudents } from "../../data/demo-data.js";
import { demoNotice, isDemoMode, readDemoState, writeDemoState } from "../../data/demo-utils.js";
import { createLoader } from "../../components/loader.js";
import { createErrorState } from "../../components/states.js";
import { replaceChildren, setBusy } from "../../utils/dom.js";
import { showToast } from "../../components/toast.js";

if (requireRole(["student"], "/pages/auth/login.html")) {
  const form = document.querySelector("#profile-form");
  const state = document.querySelector("#profile-state");
  let demoMode = false;

  const load = async () => {
    replaceChildren(state, createLoader());
    try {
      let profile;
      try {
        if (isDemoMode()) throw new Error("Demo mode is enabled.");
        profile = await getMyProfile();
        if (!profile || !profile.department) throw new Error("No student profile is available yet.");
        demoMode = false;
        form.querySelector(".demo-notice")?.remove();
      } catch (error) {
        profile = readDemoState("profile", demoStudents[0]);
        demoMode = true;
        if (!form.querySelector(".demo-notice")) form.prepend(demoNotice(true, error));
      }
      form.elements.fullName.value = profile.fullName || profile.name || "";
      form.elements.department.value = profile.department || "";
      form.elements.semester.value = profile.semester || "";
      form.elements.interests.value = (profile.interests || []).join(", ");
      form.elements.skills.value = (profile.skills || []).join(", ");
      replaceChildren(state, document.createTextNode(""));
      form.hidden = false;
    } catch (error) {
      replaceChildren(state, createErrorState(error.message, "Try again", load));
      form.hidden = true;
    }
  };

  form?.addEventListener("submit", async (event) => {
    event.preventDefault();
    const submit = form.querySelector("[type='submit']");
    setBusy(submit, true);
    try {
      const profile = {
        fullName: form.elements.fullName.value.trim(),
        department: form.elements.department.value.trim(),
        semester: Number(form.elements.semester.value),
        interests: form.elements.interests.value.split(",").map((item) => item.trim()).filter(Boolean),
        skills: form.elements.skills.value.split(",").map((item) => item.trim()).filter(Boolean),
      };
      if (demoMode) {
        writeDemoState("profile", { ...profile, avatar: demoStudents[0].avatar, bio: demoStudents[0].bio });
        showToast("Demo profile saved in this browser only.", "success");
      } else {
        await updateMyProfile(profile);
        showToast("Profile updated.", "success");
      }
    } catch (error) {
      showToast(error.message, "error");
    } finally {
      setBusy(submit, false);
    }
  });

  load();
}
