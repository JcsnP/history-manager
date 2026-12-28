import { dropdown } from "./dropdown.js";
import { allHistory, pageCount, paintAvatar, paintFavicon, savedFavicon, siteOf } from "./sites.js";

const $ = (id) => document.getElementById(id);
const CHUNK = 200;
const DAY = 86_400_000;

let items = []; // everything in history
let shown = []; // items matching the filters, in display order
let groups = []; // `shown` split by day, or one group when sorted by visits
let cursor = 0; // the group that rows are being added to
const collapsed = new Set(); // keys of the days that are folded away
let anchor = null; // last checkbox clicked, for shift-click ranges
let busy = false;
const selected = new Set(); // URLs, always a subset of `shown`

const range = dropdown($("range"), {
  label: "Last visited",
  options: [
    { value: "any", label: "Any time" },
    { value: "hour", label: "Last hour" },
    { value: "today", label: "Today" },
    { value: "yesterday", label: "Yesterday" },
    { value: "week", label: "Last 7 days" },
    { value: "month", label: "Last 30 days" },
    { value: "older", label: "Older than 30 days" },
  ],
  onChange: () => render(),
});
const ALL_SITES = { value: "", label: "All sites" };
const siteFilter = dropdown($("siteFilter"), {
  label: "Site",
  options: [ALL_SITES],
  search: "Search sites",
  onChange: () => render(),
});
const sort = dropdown($("sort"), {
  label: "Sort by",
  options: [
    { value: "newest", label: "Newest first" },
    { value: "oldest", label: "Oldest first" },
    { value: "visits", label: "Most visited" },
  ],
  onChange: () => render(),
});

const midnight = (daysAgo = 0) => {
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  d.setDate(d.getDate() - daysAgo);
  return d.getTime();
};

const ranges = {
  any: () => [0, Infinity],
  hour: () => [Date.now() - DAY / 24, Infinity],
  today: () => [midnight(), Infinity],
  yesterday: () => [midnight(1), midnight()],
  week: () => [Date.now() - 7 * DAY, Infinity],
  month: () => [Date.now() - 30 * DAY, Infinity],
  older: () => [0, Date.now() - 30 * DAY],
};

const sorts = {
  newest: (a, b) => b.lastVisitTime - a.lastVisitTime,
  oldest: (a, b) => a.lastVisitTime - b.lastVisitTime,
  visits: (a, b) => b.visitCount - a.visitCount || b.lastVisitTime - a.lastVisitTime,
};

const dayFormat = new Intl.DateTimeFormat(undefined, { weekday: "long", month: "short", day: "numeric" });
const dayYearFormat = new Intl.DateTimeFormat(undefined, { dateStyle: "medium" });
const timeFormat = new Intl.DateTimeFormat(undefined, { timeStyle: "short" });
const dateTimeFormat = new Intl.DateTimeFormat(undefined, { dateStyle: "medium", timeStyle: "short" });

const dayKey = (time) => new Date(time).toDateString();
const dayLabel = (time) => {
  if (dayKey(time) === dayKey(midnight())) return "Today";
  if (dayKey(time) === dayKey(midnight(1))) return "Yesterday";
  const sameYear = new Date(time).getFullYear() === new Date().getFullYear();
  return (sameYear ? dayFormat : dayYearFormat).format(time);
};

const el = (tag, props = {}, ...children) => {
  const node = Object.assign(document.createElement(tag), props);
  node.append(...children);
  return node;
};

const row = (item, index) => {
  const { url, visitCount, lastVisitTime } = item;
  const address = url.replace(/^https?:\/\/(www\.)?/, "");
  const title = item.title || address;
  const byDay = sort.value !== "visits";

  const check = el("input", { type: "checkbox", checked: selected.has(url), ariaLabel: `Select ${title}` });
  check.dataset.index = index;
  // Chrome won't follow links from here to chrome:// or file:// pages, so leave those as text.
  const link = siteOf(url)
    ? el("a", { className: "title", href: url, target: "_blank", rel: "noreferrer", textContent: title, title: url })
    : el("span", { className: "title", textContent: title, title: url });
  const visits = `${visitCount.toLocaleString()} visit${visitCount === 1 ? "" : "s"}`;
  const lastVisit = dateTimeFormat.format(lastVisitTime);
  const meta = byDay
    ? el("span", { className: "meta", textContent: timeFormat.format(lastVisitTime), title: `${lastVisit}, ${visits}` })
    : el("span", { className: "meta", textContent: visits, title: `Last visited ${lastVisit}` });
  const remove = el(
    "button",
    { className: "icon-button", type: "button", title: "Delete", ariaLabel: `Delete ${title}` },
    el("span", { className: "icon i-delete" }),
  );
  remove.dataset.index = index;

  const avatar = el("span", { className: "avatar", ariaHidden: "true" });
  paintAvatar(avatar, siteOf(url));
  if (siteOf(url)) paintFavicon(avatar, savedFavicon(url));

  return el(
    "div",
    { className: "row" },
    check,
    avatar,
    link,
    // An untitled page already shows its address as the title.
    el("span", { className: "url", textContent: item.title ? address : "" }),
    meta,
    remove,
  );
};

const groupByDay = () => {
  if (sort.value === "visits") return shown.length ? [{ key: null, next: 0, end: shown.length }] : [];
  const days = [];
  shown.forEach((item, i) => {
    const key = dayKey(item.lastVisitTime);
    if (days.at(-1)?.key !== key) days.push({ key, start: i, next: i, end: i });
    days.at(-1).end = i + 1;
  });
  return days;
};

const showCollapsed = (group) => {
  group.card.hidden = collapsed.has(group.key);
  group.toggle.ariaExpanded = String(!group.card.hidden);
};

const addGroup = (group) => {
  group.card = el("div", { className: "card" });
  if (group.key !== null) {
    group.count = el("span", { className: "note" });
    group.toggle = el(
      "button",
      { type: "button", className: "day" },
      el("span", { className: "icon i-down" }),
      dayLabel(shown[group.start].lastVisitTime),
      group.count,
    );
    group.toggle.onclick = () => {
      if (!collapsed.delete(group.key)) collapsed.add(group.key);
      showCollapsed(group);
      // Rows skipped while the day was folded have to go in now, ahead of the days below it.
      if (!group.card.hidden) addRows(group, Infinity);
      renderCollapseAll();
    };
    showCollapsed(group);
    $("list").append(el("h2", {}, group.toggle));
  }
  $("list").append(group.card);
};

const addRows = (group, max) => {
  const from = group.next;
  group.next = Math.min(group.end, from + max);
  group.card.append(...shown.slice(from, group.next).map((item, i) => row(item, from + i)));
  return group.next - from;
};

// Collapsed days cost no rows, so each call adds a full screenful or reaches the end.
const renderMore = (rows = CHUNK) => {
  while (rows > 0 && cursor < groups.length) {
    const group = groups[cursor];
    if (!group.card) addGroup(group);
    const folded = collapsed.has(group.key);
    if (!folded) rows -= addRows(group, rows);
    if (folded || group.next === group.end) cursor++;
  }
  renderDayCounts();
};

// Says how much is selected in each day, since a collapsed day hides its checkboxes.
const renderDayCounts = () => {
  for (const { start, end, count } of groups) {
    if (!count) continue;
    let n = 0;
    if (selected.size) for (let i = start; i < end; i++) if (selected.has(shown[i].url)) n++;
    count.textContent = n ? `${n.toLocaleString()} of ${(end - start).toLocaleString()} selected` : (end - start).toLocaleString();
  }
};

const allCollapsed = () => groups.every(({ key }) => collapsed.has(key));
const renderCollapseAll = () => {
  $("collapseAll").hidden = sort.value === "visits" || groups.length < 2;
  $("collapseAll").textContent = allCollapsed() ? "Expand all" : "Collapse all";
};

const filtersActive = () =>
  !!($("search").value.trim() || siteFilter.value || range.value !== "any");

const renderSelection = () => {
  const n = selected.size;
  $("count").textContent = n
    ? `${n.toLocaleString()} of ${pageCount(shown.length)} selected`
    : `Select all ${pageCount(shown.length)}${filtersActive() ? " found" : ""}`;
  $("selectAll").checked = n > 0 && n === shown.length;
  $("selectAll").indeterminate = n > 0 && n < shown.length;
  $("selectAll").disabled = busy || !shown.length;
  $("selection").classList.toggle("active", n > 0);
  $("deleteSelected").hidden = !n;
  $("deleteSelected").disabled = busy;
  // One delete button at a time, so "all" is never beside "selected".
  $("deleteAll").hidden = n > 0;
  $("deleteAll").disabled = busy || !items.length;
  renderDayCounts();
};

const syncChecks = () => {
  for (const c of $("list").querySelectorAll("input")) c.checked = selected.has(shown[c.dataset.index].url);
  renderSelection();
};

// keepPlace re-renders as many rows as before, so the scroll position holds.
// Without it the filters changed, so every day opens again and no match stays hidden.
const render = ({ keepPlace = false } = {}) => {
  const words = $("search").value.toLowerCase().split(/\s+/).filter(Boolean);
  const site = siteFilter.value;
  const [from, to] = ranges[range.value]();
  shown = items
    .filter((i) => {
      if (i.lastVisitTime < from || i.lastVisitTime >= to) return false;
      if (site && siteOf(i.url) !== site) return false;
      const text = `${i.title ?? ""} ${i.url}`.toLowerCase();
      return words.every((w) => text.includes(w));
    })
    .sort(sorts[sort.value]);

  // Never leave something selected that the user can no longer see.
  const visible = new Set(shown.map((i) => i.url));
  for (const url of selected) if (!visible.has(url)) selected.delete(url);

  const rows = keepPlace ? Math.max($("list").querySelectorAll(".row").length, CHUNK) : CHUNK;
  if (!keepPlace) collapsed.clear();
  groups = groupByDay();
  cursor = 0;
  anchor = null;
  $("list").replaceChildren();
  renderMore(rows);
  renderCollapseAll();
  if (!keepPlace) window.scrollTo(0, 0);

  $("range").classList.toggle("on", range.value !== "any");
  $("siteFilter").classList.toggle("on", !!site);
  $("clearSearch").hidden = !$("search").value;
  $("reset").hidden = !filtersActive();
  $("empty").hidden = !!shown.length;
  $("emptyText").textContent = items.length ? "No pages match these filters." : "No history saved.";
  renderSelection();
};

const renderSites = () => {
  const current = siteFilter.value;
  const counts = new Map();
  for (const { url } of items) {
    const site = siteOf(url);
    if (site) counts.set(site, (counts.get(site) ?? 0) + 1);
  }
  // Keep the active filter listed even once its last page is deleted.
  if (current && !counts.has(current)) counts.set(current, 0);
  const sites = [...counts].sort(([a], [b]) => a.localeCompare(b));
  siteFilter.setOptions([
    ALL_SITES,
    ...sites.map(([site, n]) => ({ value: site, label: site, note: n.toLocaleString() })),
  ]);
};

const refresh = async () => {
  items = await allHistory();
  renderSites();
  render({ keepPlace: true });
};

let statusTimer;
const say = (text, sticky = false) => {
  clearTimeout(statusTimer);
  $("status").textContent = text;
  if (!sticky) statusTimer = setTimeout(() => ($("status").textContent = ""), 4000);
};

const confirmDelete = (title, text, action) =>
  new Promise((resolve) => {
    $("confirmTitle").textContent = title;
    $("confirmText").textContent = text;
    $("confirmOk").textContent = action;
    $("confirm").returnValue = "";
    $("confirm").onclose = () => resolve($("confirm").returnValue === "ok");
    $("confirm").showModal();
  });

// Runs one deletion at a time, then reloads so the list shows what is really left.
const runDelete = async (work) => {
  if (busy) return;
  busy = true;
  renderSelection();
  try {
    say(await work());
  } catch (error) {
    console.error(error);
    say("Couldn't delete everything. The list shows what's left.");
  } finally {
    busy = false;
    await refresh();
  }
};

const deleteUrls = async (urls) => {
  for (let i = 0; i < urls.length; i += CHUNK) {
    if (urls.length > CHUNK) say(`Deleting ${i.toLocaleString()} of ${pageCount(urls.length)}…`, true);
    await Promise.all(urls.slice(i, i + CHUNK).map((url) => chrome.history.deleteUrl({ url })));
  }
  return `Deleted ${pageCount(urls.length)}`;
};

$("list").onclick = async ({ target: clicked, shiftKey }) => {
  const target = clicked.closest("button") ?? clicked; // the icon inside may take the click
  const { index } = target.dataset;
  if (index === undefined) return;
  const i = Number(index);

  if (target.matches("button")) {
    await runDelete(() => deleteUrls([shown[i].url]));
    // The clicked button is gone, so focus the one that took its place.
    const buttons = [...$("list").querySelectorAll(".row button")];
    (buttons.find((b) => b.dataset.index >= i) ?? buttons.at(-1) ?? $("search")).focus({ preventScroll: true });
    return;
  }

  const start = shiftKey && anchor !== null ? anchor : i;
  for (const { url } of shown.slice(Math.min(start, i), Math.max(start, i) + 1)) {
    if (target.checked) selected.add(url);
    else selected.delete(url);
  }
  anchor = i;
  syncChecks();
};

$("collapseAll").onclick = () => {
  if (allCollapsed()) collapsed.clear();
  else for (const { key } of groups) collapsed.add(key);
  render({ keepPlace: true });
};

$("selectAll").onchange = () => {
  if ($("selectAll").checked) for (const { url } of shown) selected.add(url);
  else selected.clear();
  syncChecks();
};

$("deleteSelected").onclick = async () => {
  const urls = [...selected];
  const ok = await confirmDelete(
    `Delete ${pageCount(urls.length)}?`,
    "Every recorded visit to the selected pages will be removed. This can't be undone.",
    "Delete",
  );
  if (ok) await runDelete(() => deleteUrls(urls));
};

$("deleteAll").onclick = async () => {
  const ok = await confirmDelete(
    "Delete all history?",
    `All ${pageCount(items.length)} will be removed${filtersActive() ? ", including pages hidden by your filters" : ""}. This can't be undone.`,
    "Delete all history",
  );
  if (!ok) return;
  await runDelete(async () => {
    await chrome.history.deleteAll();
    return "Deleted all history";
  });
};

let searchTimer;
$("search").oninput = () => {
  $("clearSearch").hidden = !$("search").value;
  clearTimeout(searchTimer);
  searchTimer = setTimeout(render, 150);
};
$("filters").onsubmit = (event) => event.preventDefault();
$("clearSearch").onclick = () => {
  clearTimeout(searchTimer);
  $("search").value = "";
  render();
  $("search").focus();
};
$("reset").onclick = () => {
  $("search").value = "";
  siteFilter.value = "";
  range.value = "any";
  render();
  $("search").focus();
};

new IntersectionObserver(([entry]) => entry.isIntersecting && renderMore(), { rootMargin: "800px" }).observe($("more"));

// Pick up visits made in other tabs, but never move rows while they're being used.
document.addEventListener("visibilitychange", () => {
  if (!document.hidden && !busy && !$("confirm").open) refresh();
});

await refresh();
