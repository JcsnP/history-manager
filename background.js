import { getPaused, getPausedAll, matches, siteOf } from "./sites.js";

chrome.history.onVisited.addListener(async ({ url }) => {
  if (!siteOf(url)) return; // not a website
  if ((await getPausedAll()) || (await getPaused()).some((site) => matches(url, site))) {
    await chrome.history.deleteUrl({ url });
  }
});
