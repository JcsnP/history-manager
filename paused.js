import { getPaused, getPausedAll, matches, paintAvatar, parseSite, setPaused } from "./sites.js";

const $ = (id) => document.getElementById(id);

const say = (text, isError = false) => {
  $("status").textContent = text;
  $("status").classList.toggle("invalid", isError);
  $("newSite").ariaInvalid = String(isError);
};

// The paused site that already includes this one, if any.
const coveredBy = async (site) => (await getPaused()).find((s) => matches(`https://${site}`, s));

const row = (site) => {
  const li = document.createElement("li");
  const avatar = document.createElement("span");
  const name = document.createElement("span");
  const remove = document.createElement("button");
  avatar.className = "avatar";
  avatar.ariaHidden = "true";
  paintAvatar(avatar, site);
  name.className = "name";
  name.textContent = name.title = site;
  remove.type = "button";
  remove.textContent = "Remove";
  remove.ariaLabel = `Remove ${site}`;
  remove.onclick = async () => {
    await setPaused(site, false);
    const parent = await coveredBy(site);
    if (await getPausedAll()) return say(`Removed ${site}, but all websites are still paused.`);
    say(parent ? `Removed ${site}, but ${parent} still pauses it.` : `Removed ${site}. New visits will be saved.`);
  };
  li.append(avatar, name, remove);
  return li;
};

const render = async () => {
  const paused = (await getPaused()).sort((a, b) => a.localeCompare(b));
  $("allPaused").hidden = !(await getPausedAll());
  const buttons = () => [...$("list").querySelectorAll("button")];
  const focused = document.activeElement;
  const index = buttons().indexOf(focused);
  $("count").textContent = paused.length ? `${paused.length.toLocaleString()} paused` : "No paused sites yet";
  $("list").hidden = !paused.length;
  $("list").replaceChildren(...paused.map(row));
  if (index < 0) return;
  // The focused button was replaced: go to the same site, or the one that took its place.
  const now = buttons();
  (now.find((b) => b.ariaLabel === focused.ariaLabel) ?? now[index] ?? now.at(-1) ?? $("newSite")).focus();
};

$("newSite").oninput = () => say("");
$("add").onsubmit = async (event) => {
  event.preventDefault();
  $("newSite").focus();
  const site = parseSite($("newSite").value);
  if (!site) return say("Enter a site address, like example.com.", true);
  const covering = await coveredBy(site);
  if (!covering) await setPaused(site, true);
  $("newSite").value = "";
  if (!covering) say(`Paused ${site}.`);
  else say(covering === site ? `${site} is already paused.` : `${site} is already paused by ${covering}.`);
};

// Covers changes made here, in the popup and in other tabs.
chrome.storage.local.onChanged.addListener(({ paused, pausedAll }) => (paused || pausedAll) && render());
await render();
