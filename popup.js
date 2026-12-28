import { clearHistory, getPaused, getPausedAll, historyUrls, matches, pageCount, paintAvatar, paintFavicon, setPaused, setPausedAll, siteOf } from "./sites.js";

const $ = (id) => document.getElementById(id);

const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
const url = tab?.url ?? "";
let site = siteOf(url);

const showSite = async () => {
  const current = site;
  $("site").textContent = current;
  if (!$("avatar").classList.contains("favicon")) paintAvatar($("avatar"), current);
  $("pages").textContent = "Counting pages…";
  $("clear").disabled = true;
  const { length } = await historyUrls(current);
  if (current !== site) return; // the site changed while this was counting
  $("pages").textContent = length ? `${pageCount(length)} saved` : "No pages saved";
  $("clear").disabled = !length;
};

const render = async () => {
  const [paused, pausedAll] = await Promise.all([getPaused(), getPausedAll()]);
  // If a parent domain is paused, control that one: the broadest, since it decides what is kept.
  const [covering] = paused.filter((s) => matches(url, s)).sort((a, b) => a.length - b.length);
  if (covering) site = covering;
  if (site && $("site").textContent !== site) showSite();
  const isPaused = pausedAll || paused.includes(site);
  $("state").textContent = isPaused ? "New visits aren't kept." : "Visits are being saved.";
  $("state").classList.toggle("paused", isPaused);
  $("toggle").checked = isPaused;
  $("toggle").disabled = pausedAll; // one site can't be resumed while everything is paused
  $("toggleAll").checked = pausedAll;
};

$("toggle").onchange = async () => {
  await setPaused(site, $("toggle").checked);
  await render();
};

$("toggleAll").onchange = async () => {
  await setPausedAll($("toggleAll").checked);
  await render();
};

let armed = false;
const arm = (on) => {
  armed = on;
  $("clear").classList.toggle("armed", on);
  $("clear").textContent = on ? "Delete forever?" : "Clear";
};
$("clear").onblur = () => arm(false);
$("clear").onclick = async () => {
  if (!armed) return arm(true);
  arm(false);
  $("clear").disabled = true;
  $("pages").textContent = `Deleted ${pageCount(await clearHistory(site))}`;
};

$("settings").onclick = async () => {
  await chrome.tabs.create({ url: "settings.html" });
  window.close();
};

$("current").hidden = !site;
$("noSite").hidden = !!site;
await render();
if (site && tab.favIconUrl) paintFavicon($("avatar"), tab.favIconUrl);
