# History Manager

Chrome extension (Manifest V3) that pauses, searches and deletes browser history. Vanilla JS, HTML and CSS, loaded by Chrome exactly as written: no dependencies, build step or automated tests. Keep it that way unless asked.

## Checking a change

- Syntax: `for f in *.js; do node --check "$f" || break; done`
- Behaviour needs Chrome with the extension loaded unpacked. The manual test list is in `CONTRIBUTING.md`. If you can't run it, say which items are untested.
- Test deletion only in a throwaway Chrome profile. It is irreversible, and history may belong to the user's real profile.

## Behaviour to preserve

- **Pausing is delete-after-visit.** `background.js` calls `chrome.history.deleteUrl`, which removes every visit to that URL, including visits from before the pause. Chrome has no API to prevent recording.
- **Pausing all websites is a separate flag** (`pausedAll`), never a change to the `paused` list, so turning it off restores the per-site choices. It covers http(s) only.
- **A "page" is a URL, not a visit.** `chrome.history.search` returns one item per URL with its last visit time, so date filters match on last visit and deletion removes all visits.
- **Site matching has one home:** `siteOf` and `matches` in `sites.js`. `siteOf` strips only a leading `www.` or `m.`, and never down to a bare ending (`m.com` stays `m.com`); `matches` covers the site and its subdomains, and must reject lookalikes (`notfacebook.com` for `facebook.com`). Both ignore anything that isn't http(s).
- **The popup controls a paused parent domain** when there is one, rather than the exact host of the tab.
- **Selection stays a subset of what the filters show** (`selected` and `shown` in `history.js`), so nobody deletes a page they can't see. Days the user collapsed still count as shown; their header displays the selected count.
- **Bulk deletion is confirmed:** a dialog on the history page, a second click in the popup. Deleting a single row is immediate.
- **Focus moves somewhere useful** when the control that had it is removed.

## Conventions

- `theme.js` is a classic script in `<head>` using `localStorage`, because the theme must be set synchronously before first paint. Everything else is an ES module using `chrome.storage.local`.
- Page titles and URLs are untrusted. Put them in the DOM through `textContent` or properties, never `innerHTML`.
- Colours come from the custom properties in `base.css`, each defined for light and dark. Icons are CSS masks: add `--icon-name` and an `.i-name` class there.
- History can hold many thousands of items. Rows render in chunks through `renderMore`; keep per-item work out of the initial render.
- Comments explain why, not what. UI copy is short, plain sentence case.
- A new permission or network request changes the privacy promise: raise it with the user first, then update the Privacy section of `README.md`.
- `icons/icon-16.svg` and `icon-32.svg` are simplified drawings for those sizes; `icon.svg` is the source for 48 and 128. The PNGs are what Chrome loads, so export them again after editing an SVG.
