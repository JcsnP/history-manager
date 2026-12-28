import { getPausedAll, setPausedAll } from "./sites.js";

document.getElementById("version").textContent = `Version ${chrome.runtime.getManifest().version}`;

const pauseAll = document.getElementById("pauseAll");
const render = async () => {
  pauseAll.checked = await getPausedAll();
};
pauseAll.onchange = () => setPausedAll(pauseAll.checked);

// Covers changes made in the popup and in other tabs.
chrome.storage.local.onChanged.addListener(({ pausedAll }) => pausedAll && render());
await render();
