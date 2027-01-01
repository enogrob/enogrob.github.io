# ZOAT ChatGPT Bridge

The Chrome extension intercepts the blog's Ask ChatGPT icon and inserts the code into a ChatGPT composer. It prefers the most recently accessed conversation tab, then another ChatGPT tab, and creates a tab only when none exists. Existing drafts are preserved and the prompt is never sent automatically.

## Install locally

1. Download this folder from the repository.
2. Open `chrome://extensions` and enable Developer mode.
3. Select **Load unpacked** and choose the folder containing `manifest.json`.
4. Reload the blog and any already open ChatGPT tabs so the content scripts are present.
5. Click the ChatGPT icon beside a code block and review the draft before sending.

Supported blog origins are `https://enogrob.github.io`, `http://localhost` and `http://127.0.0.1` (including local ports). The normal blog link remains available without the extension. Modified clicks use the normal link.

## Limitations

You must be signed in to ChatGPT to use the composer. The extension targets the latest accessed conversation when several are open. ChatGPT may change its composer markup, which can require updating the selector or insertion method in `chatgpt.js`. It cannot insert into the ChatGPT Work side panel or a desktop app conversation. It requests access to the listed blog pages and ChatGPT; code is sent to the selected ChatGPT tab only after clicking the icon. No message is submitted automatically.

## Checks

The JavaScript files can be syntax-checked with `node --check blog.js`, `node --check background.js` and `node --check chatgpt.js`. Verify in Chrome with a draft already present, multiple ChatGPT tabs, no ChatGPT tabs, and the blog without the extension.
