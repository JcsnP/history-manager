<img src="icons/icon-128.png" width="64" alt="">

# History Manager

A Chrome extension that pauses browser history for the sites you choose, clears a site's history from the toolbar, and lets you search and delete across everything Chrome has saved.

It is plain HTML, CSS and JavaScript, with no dependencies and no build step.

## Features

**In the toolbar popup**

- Pause history for the current site. Subdomains are included.
- Pause history for all websites at once. Your list of paused sites is kept for when you turn it off.
- See how many of the site's pages are saved, and delete them all.

**On the paused sites page**

- See every paused site in one list.
- Add any site by typing or pasting its address, or remove one to save its history again.

**On the full history page**

- Search titles and addresses, and filter by site or by when a page was last visited.
- Sort by newest, oldest or most visited, and collapse days you don't need.
- Delete one page, a selection (shift-click selects a range) or all history.

A sidebar links the full pages: history, paused sites and settings, where you choose a light, dark or system theme. It also has the switch that pauses all websites.

## Install from source

You need Chrome 120 or newer.

1. Clone or download this repository.
2. Open `chrome://extensions` and turn on **Developer mode**.
3. Click **Load unpacked** and select the folder that contains `manifest.json`.

## Know before you use it

- **Deletion is permanent.** There is no undo.
- **Pausing works by deleting.** Chrome can't be told to skip a site, so the extension deletes each address right after you visit it. If you had visited that same address before pausing, those older visits go too. The site's other saved pages stay until you clear them. With all websites paused, this applies to every page you revisit.
- **Pages are deleted whole.** The list has one row per page, not per visit. Filtering to "Last hour" and deleting a page removes every visit to it, including older ones.
- **Only this browser's history is affected.** Your network, the sites you visit and Google Activity may still record visits. Cookies, cache and downloads are left alone.
- **Pausing covers `http` and `https` pages only.** Pausing `www.example.com` or `m.example.com` pauses all of `example.com`. Pausing another subdomain, such as `mail.example.com`, leaves the rest of the site alone.

## Privacy

The extension has no server, analytics or remote code. Your paused sites, whether all websites are paused, and your theme choice are stored locally by the extension.

One request can leave your browser: opening the popup displays the current site's icon from the address the site gave Chrome, which may load it from that site. The request sends no referrer. The history page uses icons Chrome has already saved.

| Permission | Why it's needed |
| --- | --- |
| `history` | Read, search and delete history, and notice new visits while paused |
| `storage` | Remember which sites are paused, or that all are |
| `activeTab` | Know which site you're on when you open the popup |
| `favicon` | Show Chrome's saved site icons on the history page |

## Development

Edit the files, then reload the extension from `chrome://extensions`. [CONTRIBUTING.md](CONTRIBUTING.md) covers the workflow, what to test and how to package a release.

| File | Role |
| --- | --- |
| `manifest.json` | Extension manifest (Manifest V3) |
| `background.js` | Service worker that deletes new visits to paused sites, or to all websites |
| `sites.js` | Shared logic: site matching, paused list, history queries, site icons |
| `popup.*` | Toolbar popup |
| `paused.*` | Paused sites page |
| `settings.*` | Settings page, also the extension's options page |
| `sidebar.*` | Sidebar and layout shared by the full pages |
| `history.*` | Full history page |
| `dropdown.js` | Accessible dropdown used on the history page |
| `theme.js` | Light and dark theme switching |
| `base.css` | Colours, icons and components shared by all pages |

Found a security problem? See [SECURITY.md](SECURITY.md).

## License

[MIT](LICENSE). Most of the interface icons in `base.css` are from Google's [Material Icons](https://github.com/google/material-design-icons), licensed under [Apache 2.0](https://www.apache.org/licenses/LICENSE-2.0).
