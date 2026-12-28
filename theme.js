// Loaded as a classic script in <head>, so the theme is set before the first paint.
// localStorage rather than chrome.storage because it can be read synchronously.
{
  const systemDark = matchMedia("(prefers-color-scheme: dark)");
  const system = () => (systemDark.matches ? "dark" : "light");
  const current = () => localStorage.getItem("theme") ?? system();
  const other = () => (current() === "dark" ? "light" : "dark");

  const save = (theme) => {
    if (theme === "system") localStorage.removeItem("theme");
    else localStorage.setItem("theme", theme);
    apply();
  };

  const apply = () => {
    document.documentElement.dataset.theme = current();
    const button = document.getElementById("theme");
    if (button) button.title = button.ariaLabel = `Switch to ${other()} theme`;
    const choice = localStorage.getItem("theme") ?? "system";
    for (const radio of document.getElementsByName("theme")) radio.checked = radio.value === choice;
  };

  apply();
  systemDark.addEventListener("change", apply);
  window.addEventListener("storage", apply); // changed on another open page
  document.addEventListener("DOMContentLoaded", () => {
    apply();
    // The popup has a button, the settings page has radio buttons, the other pages have neither.
    const button = document.getElementById("theme");
    // Switching back to the system's theme goes back to following it.
    if (button) button.onclick = () => save(other() === system() ? "system" : other());
    for (const radio of document.getElementsByName("theme")) radio.onchange = () => save(radio.value);
  });
}
