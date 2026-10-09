// Show / hide password buttons on the login and register pages.
document.querySelectorAll("[data-toggle-password]").forEach((button) => {
  const input = document.getElementById(button.dataset.togglePassword);
  if (!input) return;

  button.addEventListener("click", () => {
    const show = input.type === "password";
    input.type = show ? "text" : "password";
    button.setAttribute("aria-pressed", String(show));
    button.setAttribute("aria-label", show ? "Hide password" : "Show password");
    button.querySelector("[data-eye]")?.classList.toggle("hidden", show);
    button.querySelector("[data-eye-off]")?.classList.toggle("hidden", !show);
  });
});