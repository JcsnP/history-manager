const hostOf = (url) => {
  try {
    const { protocol, hostname } = new URL(url);
    return /^https?:$/.test(protocol) ? hostname : null;
  } catch {
    return null;
  }
};

export const siteOf = (url) => hostOf(url)?.replace(/^(www|m)\./, "") ?? null;

// "facebook.com" matches facebook.com and any subdomain, not notfacebook.com
export const matches = (url, site) => {
  const host = hostOf(url);
  return host === site || !!host?.endsWith(`.${site}`);
};

export const getPaused = async () =>
  (await chrome.storage.local.get({ paused: [] })).paused;

export const setPaused = async (site, on) => {
  const others = (await getPaused()).filter((s) => s !== site);
  await chrome.storage.local.set({ paused: on ? [...others, site] : others });
};

// A letter on a colour that stays the same for each site.
export const paintAvatar = (node, site) => {
  let hue = 0;
  for (const c of site ?? "") hue = (hue * 31 + c.codePointAt(0)) % 360;
  node.textContent = site?.[0] ?? "•";
  node.style.setProperty("--hue", hue);
};

// Swap the letter for an icon once it loads; if it can't, the letter stays.
export const paintFavicon = (node, src) => {
  const icon = new Image();
  icon.alt = "";
  icon.referrerPolicy = "no-referrer";
  icon.onload = () => {
    node.replaceChildren(icon);
    node.classList.add("favicon");
  };
  icon.src = src;
};

// The icon Chrome has saved for a page, at twice the 32px it's shown at.
export const savedFavicon = (url) =>
  chrome.runtime.getURL(`/_favicon/?${new URLSearchParams({ pageUrl: url, size: 64 })}`);

export const pageCount = (n) => `${n.toLocaleString()} page${n === 1 ? "" : "s"}`;

// One item per page (not per visit), across all of history.
export const allHistory = () =>
  chrome.history.search({ text: "", startTime: 0, maxResults: 1_000_000 });

export const historyUrls = async (site) =>
  (await allHistory()).map((i) => i.url).filter((url) => matches(url, site));

export const clearHistory = async (site) => {
  const urls = await historyUrls(site);
  await Promise.all(urls.map((url) => chrome.history.deleteUrl({ url })));
  return urls.length;
};
