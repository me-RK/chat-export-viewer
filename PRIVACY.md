# 🔒 Privacy

**Short version: your chats never leave your device.**

| Question | Answer |
|---|---|
| Is anything uploaded? | **No.** There is no server. Files are read by your browser on your device. |
| Can the page contact the internet? | **No.** A Content Security Policy (`default-src 'none'`) blocks all network requests. Links inside messages open only if you tap them. |
| Are my export files changed? | **No.** They are only read. |
| What is saved, and where? | The chats and media you add are saved in **your browser's IndexedDB**, on this device only, so you don't have to pick them again. Your "This is me" choice and theme are saved in localStorage. |
| How do I delete saved data? | **⋮ → Manage stored chats → Remove** (one chat) or **Remove all from viewer**. Clearing the browser's site data also removes everything. Your original files are not touched. |
| Does the installed (offline) app store anything else? | On the web address only, a service worker keeps a copy of the app's own files (page, icons, manifest) so it opens offline. It never sees or stores your chats or media. |
| Any analytics, cookies or tracking? | **None.** |
| Who can see my chats? | Anyone who can use this browser on this device. On shared devices, remove chats when done or use a private window. |

You can check this yourself: open DevTools → **Network** while using the app – only the page itself and local `blob:` URLs appear.
