# Security policy

## Report a vulnerability

Please don't open a public issue. On this repository's **Security** tab, click **Report a vulnerability** to send a private report.

Include:

- what an attacker could do
- steps to reproduce it
- your Chrome version and the extension version, shown on `chrome://extensions`

Leave out your real browsing history: use example addresses, and check screenshots before attaching them.

This is a volunteer project, so response times vary. Please allow time for a fix before sharing details publicly.

## Supported versions

Fixes go into the latest version only.

## What counts

The extension can read and delete all browser history, so these matter most:

- a website running code in the extension's pages, for example through a crafted page title or address
- browsing history or the list of paused sites leaking to a website or anyone else
- a website causing history to be deleted, other than its own pages while it is paused
- visits to a paused site staying in history

These are known limits, not vulnerabilities:

- A visit to a paused site is saved for a moment before it is deleted.
- Networks, websites, Google Activity and other software may keep their own records.
- Someone with access to your computer or Chrome profile can see your paused sites.
- Opening the popup may load the current site's icon from that site.
