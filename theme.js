// Loaded as a classic script in <head>, so the theme is set before the first paint.
// localStorage rather than chrome.storage because it can be read synchronously.
{
  const systemDark = matchMedia("(prefers-color-scheme: dark)");
  const system = () => (systemDark.matches ? "dark" : "light");
  const current = () => localStorage.getItem("theme") ?? system();
  const other = () => (current() === "dark" ? "light" : "dark");

  const apply = () => {
    document.documentElement.dataset.theme = current();
    const button = document.getElementById("theme");
    if (button) button.title = button.ariaLabel = `Switch to ${other()} theme`;
  };

  apply();
  systemDark.addEventListener("change", apply);
  window.addEventListener("storage", apply); // changed on another open page
  document.addEventListener("DOMContentLoaded", () => {
    apply();
    document.getElementById("theme").onclick = () => {
      const theme = other();
      // Switching back to the system's theme goes back to following it.
      if (theme === system()) localStorage.removeItem("theme");
      else localStorage.setItem("theme", theme);
      apply();
    };
  });
}
