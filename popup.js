import { clearHistory, getPaused, historyUrls, matches, pageCount, paintAvatar, paintFavicon, setPaused, siteOf } from "./sites.js";

const $ = (id) => document.getElementById(id);

const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
const url = tab?.url ?? "";
// If a parent domain is already paused, control that one.
const site = (await getPaused()).find((s) => matches(url, s)) ?? siteOf(url);

const pausedRow = (s) => {
  const li = document.createElement("li");
  const name = document.createElement("span");
  const resume = document.createElement("button");
  li.className = "row";
  name.className = "name";
  name.textContent = name.title = s;
  resume.textContent = "Resume";
  resume.setAttribute("aria-label", `Resume history for ${s}`);
  resume.onclick = async () => {
    await setPaused(s, false);
    await render();
    // The clicked button is gone, so move keyboard focus somewhere useful.
    ($("list").querySelector("button") ?? $("toggle")).focus();
  };
  li.append(name, resume);
  return li;
};

const render = async () => {
  const paused = await getPaused();
  const isPaused = paused.includes(site);
  $("state").textContent = isPaused ? "Paused. New visits aren't kept." : "Visits are being saved.";
  $("state").classList.toggle("paused", isPaused);
  $("toggle").checked = isPaused;

  const others = paused.filter((s) => s !== site);
  $("others").hidden = !others.length;
  $("othersTitle").textContent = site ? "Also paused" : "Paused sites";
  $("list").replaceChildren(...others.map(pausedRow));
};

$("toggle").onchange = async () => {
  await setPaused(site, $("toggle").checked);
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

$("manage").onclick = async () => {
  await chrome.tabs.create({ url: "history.html" });
  window.close();
};

$("site").textContent = site;
paintAvatar($("avatar"), site);
if (site && tab.favIconUrl) paintFavicon($("avatar"), tab.favIconUrl);
$("current").hidden = !site;
$("noSite").hidden = !!site;
await render();

if (site) {
  const { length } = await historyUrls(site);
  $("pages").textContent = length ? `${pageCount(length)} saved` : "No pages saved";
  $("clear").disabled = !length;
}
