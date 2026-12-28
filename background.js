import { getPaused, matches } from "./sites.js";

chrome.history.onVisited.addListener(async ({ url }) => {
  const paused = await getPaused();
  if (paused.some((site) => matches(url, site))) {
    await chrome.history.deleteUrl({ url });
  }
});
