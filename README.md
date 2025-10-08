# Shopee API Capture (unpacked extension)

This is a small Chrome/Edge extension that captures API responses made via fetch() and XMLHttpRequest from web pages and stores them locally so you can inspect them from the popup.

This repository uses Manifest V3 by default (background service worker). MV3 is recommended for long-term compatibility with current Chrome/Edge releases.

Notes about MV3

- Background scripts run as service workers. Service workers are event-driven and may be terminated when idle. Our `background.js` uses chrome.runtime.onMessage and chrome.storage; these APIs work in service workers, but avoid relying on persistent in-memory state.
- If you previously loaded an MV2 version of this extension, remove it from chrome://extensions and load the unpacked MV3 folder instead.

How to load

1. Open Chrome or Edge and go to chrome://extensions (or edge://extensions).
2. Enable "Developer mode".
3. Click "Load unpacked" and select the folder: `c:\xampp\htdocs\my-project\shopee-ext`.
4. Open a page (for example the Shopee site) and perform actions that make API calls.
5. Click the extension icon to open the popup and view captured responses.

Notes

- The extension injects code into each page to monkey-patch `fetch` and `XMLHttpRequest`. It captures bodies up to 10k characters and keeps up to 500 items.
- Some pages with strict CSP may block script injection; in that case consider using the background page or debugging the page directly.
- This is intended for debugging and development only.
