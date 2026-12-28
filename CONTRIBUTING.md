# Contributing

Bug reports, fixes and ideas are welcome. For anything larger than a small fix, please open an issue first so we can agree on the approach.

Report security problems privately, as described in [SECURITY.md](SECURITY.md).

## Set up

There is nothing to install or build.

1. Fork and clone the repository.
2. Create a separate Chrome profile for testing. The extension deletes history permanently, so keep it away from your own.
3. In that profile, open `chrome://extensions`, turn on **Developer mode**, click **Load unpacked** and select the repository folder.

After an edit, reopen the popup or refresh the page you changed. For changes to `manifest.json` or `background.js`, click the reload button on the extension's card first.

To debug the popup, right-click it and choose **Inspect**. For the background script, use the **service worker** link on the extension's card.

## Guidelines

- Keep it dependency-free: no packages, frameworks or build step.
- Match the style of the surrounding code. Comments should explain why, not what.
- Set page titles and addresses with `textContent`, never `innerHTML`. Websites control that text.
- Use the colour variables in `base.css` so both themes work.
- Avoid new permissions and network requests. If a feature needs one, discuss it in an issue first.

[CLAUDE.md](CLAUDE.md) lists the behaviour that changes must preserve. It is written for AI coding tools, but it's useful to people too.

## Test your change

There are no automated tests. With a recent version of Node.js you can check syntax:

```sh
for f in *.js; do node --check "$f" || break; done
```

Then try the parts your change could affect:

- **Pause:** pause a site, visit a page on it and on a subdomain, and check that neither is saved. Resume it and check that visits are saved again.
- **Pause all websites:** turn it on from a normal site and from a `chrome://` page. Check that no visit is saved, the site's own switch is locked on and the paused sites page says so. Turn it off and check that only listed sites are still paused. Repeat from the sidebar, with two pages open to see both switches change.
- **Paused sites page:** open it from the sidebar. Add a site by name and by full address, an invalid one and a duplicate, then remove one.
- **Sidebar and settings:** move between the pages at wide and narrow widths. Open settings from the extension's options and try each theme.
- **Popup:** open it on a normal site, on a subdomain of a paused site, and on a `chrome://` page. Clear a site's history. Open settings with its icon.
- **History page:** try search, each filter and each sort order. Collapse days and scroll through a long list.
- **Deletion:** delete one page, a shift-click selection and all history. Cancel a confirmation and check that nothing is deleted.
- **Interface:** check light and dark themes, a narrow window, and keyboard-only use.

## Open a pull request

Keep each pull request to one change. Say what it changes, why, and what you tested. Include screenshots for visual changes. By contributing, you agree that your work is released under the [MIT License](LICENSE).

## Package a release

For maintainers:

1. Update `version` in `manifest.json` and add the changes to [CHANGELOG.md](CHANGELOG.md).
2. Create the zip:

   ```sh
   rm -f history-manager.zip
   zip -r history-manager.zip manifest.json *.html *.css *.js icons -x '*.svg' '*.DS_Store'
   ```

3. Load the unzipped copy in Chrome and run through the test list above.
4. On an up-to-date `main`, run `scripts/tag.sh`. It tags the commit with the version in `manifest.json`, such as `v1.3.1`, and pushes the tag.
5. Attach the zip to a GitHub release for that tag.
