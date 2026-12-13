import { login } from "../../services/auth.service.js";
import { validateEmail, validatePassword, validateRequired } from "../../utils/validators.js";
import { setBusy } from "../../utils/dom.js";
import { showToast } from "../../components/toast.js";

const form = document.querySelector("#login-form");

function setError(id, message) {
  document.querySelector(`#${id}-error`).textContent = message;
}

form?.addEventListener("submit", async (event) => {
  event.preventDefault();

  const email = form.elements.email.value.trim();
  const password = form.elements.password.value;
  let valid = true;

  setError("email", "");
  setError("password", "");

  if (!validateRequired(email) || !validateEmail(email)) {
    setError("email", "Enter a valid university email.");
    valid = false;
  }
  if (!validatePassword(password)) {
    setError("password", "Password must be at least 8 characters.");
    valid = false;
  }
  if (!valid) return;

  const submit = form.querySelector("[type='submit']");
  setBusy(submit, true);
  try {
    const result = await login({ email, password });
    const user = result.user || result;
    if (!user.role) {
      showToast("The server did not return an account role. Please contact support.", "error");
      return;
    }
    showToast("Signed in successfully.", "success");
    window.location.replace(["admin", "administrator"].includes(String(user.role).toLowerCase())
      ? "/pages/admin/dashboard.html"
      : "/pages/student/dashboard.html");
  } catch (error) {
    showToast(error.message, "error");
  } finally {
    setBusy(submit, false);
  }
});

document.querySelectorAll("[data-password-toggle]").forEach((toggle) => {
  toggle.addEventListener("click", () => {
    const input = document.querySelector(toggle.dataset.passwordToggle);
    const reveal = input.type === "password";
    input.type = reveal ? "text" : "password";
    toggle.textContent = reveal ? "Hide" : "Show";
    toggle.setAttribute("aria-pressed", String(reveal));
  });
});
