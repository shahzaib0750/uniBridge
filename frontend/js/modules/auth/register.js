import { register } from "../../services/auth.service.js";
import { validateEmail, validatePassword, validateRequired } from "../../utils/validators.js";
import { setBusy } from "../../utils/dom.js";
import { showToast } from "../../components/toast.js";

const form = document.querySelector("#register-form");

function setError(id, message) {
  document.querySelector(`#${id}-error`).textContent = message;
}

form?.addEventListener("submit", async (event) => {
  event.preventDefault();

  const fullName = form.elements.fullName.value.trim();
  const email = form.elements.email.value.trim();
  const password = form.elements.password.value;
  const confirmPassword = form.elements.confirmPassword.value;
  const department = form.elements.department.value.trim();
  const semester = form.elements.semester.value;
  let valid = true;

  ["fullName", "email", "password", "confirmPassword", "department", "semester"].forEach((id) => setError(id, ""));

  if (!validateRequired(fullName)) {
    setError("fullName", "Enter your full name.");
    valid = false;
  }
  if (!validateEmail(email)) {
    setError("email", "Enter a valid university email.");
    valid = false;
  }
  if (!validatePassword(password)) {
    setError("password", "Password must be at least 8 characters.");
    valid = false;
  }
  if (confirmPassword !== password) {
    setError("confirmPassword", "Passwords do not match.");
    valid = false;
  }
  if (!validateRequired(department)) {
    setError("department", "Select your department.");
    valid = false;
  }
  if (!validateRequired(semester)) {
    setError("semester", "Select your semester.");
    valid = false;
  }
  if (!valid) return;

  const submit = form.querySelector("[type='submit']");
  setBusy(submit, true);
  try {
    await register({ fullName, email, password, department, semester: Number(semester) });
    showToast("Account created. Please sign in.", "success");
    window.location.replace("/pages/auth/login.html");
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
