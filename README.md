<div align="center">

# 💬 Chat Export Viewer

**View your exported WhatsApp chats like in the app – offline, in your browser, nothing uploaded.**

[![Version](https://img.shields.io/badge/version-1.2.0-blue.svg)](#-version-history)
[![License](https://img.shields.io/badge/license-MIT-green.svg)](LICENSE)
[![HTML5](https://img.shields.io/badge/HTML5-single%20file-orange.svg)](chat-export-viewer.html)
[![JavaScript](https://img.shields.io/badge/JavaScript-vanilla-yellow.svg)](src/)
[![PWA](https://img.shields.io/badge/PWA-installable-5a0fc8.svg)](#-install-as-an-app)
[![Offline](https://img.shields.io/badge/works-offline-brightgreen.svg)](#-privacy--security)
[![No Upload](https://img.shields.io/badge/uploads-none-brightgreen.svg)](PRIVACY.md)
[![Mobile](https://img.shields.io/badge/mobile-friendly-brightgreen.svg)](#-getting-started)
[![Supports](https://img.shields.io/badge/v1-WhatsApp%20exports-25D366.svg)](#-supported-exports)
[![Live Demo](https://img.shields.io/badge/Live%20Demo-Open%20App-25D366?style=for-the-badge)](https://me-rk.github.io/chat-export-viewer/)

**🚀 [Open Chat Export Viewer online](https://me-rk.github.io/chat-export-viewer/)** – works on phone and computer. Your chats still stay on your device.

<img src="docs/screenshots/phone-chat-list.png" alt="Chat Export Viewer chat list on a phone" width="230">&nbsp;
<img src="docs/screenshots/phone-chat.png" alt="An exported WhatsApp group chat shown as chat bubbles" width="230">&nbsp;
<img src="docs/screenshots/phone-stats.png" alt="Chat statistics: messages per person, per day and active hours" width="230">

</div>

**Chat Export Viewer** is a free **WhatsApp chat export viewer** that runs in your browser.
Open the **WhatsApp .zip or .txt export** of any group chat and read it again in a familiar chat layout – with **photos, stickers, voice notes, videos and documents**, **search**, **filters** and **chat stats**.
It is one HTML file. It works **offline and locally**. **Nothing is uploaded** – your chats never leave your device.

> 🧪 **v1 supports WhatsApp chat exports only.**
> Chat Export Viewer is an independent project. It is **not affiliated with, endorsed by or connected to WhatsApp or Meta**.

*Screenshots use made-up demo chats from [`examples/`](examples/).*

---

## 🎯 Primary Purpose

**Make exported WhatsApp group chats easy to read, search and keep – without giving them to anyone.**

When you export a WhatsApp chat you get a `.zip` with a long text file and loose media files. That is hard to read.
Chat Export Viewer turns it back into a chat you can scroll, search and explore. Many groups can be loaded side by side.

### Key Benefits

- 🔒 **Private**: runs 100% in your browser. No server, no account, no upload.
- 📦 **One file**: download `chat-export-viewer.html` and open it. No install.
- 📱 **Phone-first**: built for small screens, works on desktop too.
- 🗂️ **Many groups**: load all your exported group chats and switch between them.
- 💾 **Remembers**: chats you add are kept in your browser for next time.

---

## ✨ Features

- 💬 **Chat layout** – bubbles, sender names in colour, date separators, system messages in the middle
- 🙋 **"This is me"** – pick your own name once; your messages show on the right in green
- 🖼️ **Media inline** – photos, stickers (.webp), videos (.mp4), voice notes (.opus), PDFs and other files from the export
- 🔍 **Full-text search** – search one chat (with next / previous) or **all chats at once**, with highlighted matches
- 🎛️ **Filters** – by date range, by person, and by type: text, photo, sticker, video, voice/audio, document, media omitted
- 📅 **Jump to date** – go straight to any day
- 📊 **Chat stats** – messages per person, messages per day, active-hours heatmap (24h × 7 days), top words; for one chat or all chats
- 🗂️ **Many exports at once** – pick several `.zip` files, an unzipped export folder, or a parent folder with many exports
- 🌗 **Dark and light theme**
- 🧹 **Remove from viewer** – removes only the browser copy, never your files
- ⚡ **Fast** – parsing runs in a background worker; long chats (tested with 20,000 messages) open instantly

---

## 📥 Supported Exports

**v1: WhatsApp chat exports**

| What you have | Supported |
|---|---|
| `WhatsApp Chat with <group>.zip` (text + media) | ✅ |
| An unzipped export folder (`.txt` + media files) | ✅ |
| A standalone `.txt` export (no media) | ✅ |
| Android format `29/10/26, 5:57 pm - Name: message` | ✅ |
| iPhone format `[29/10/2026, 5:57:12 PM] Name: message` (`_chat.txt`) | ✅ |
| 12-hour and 24-hour times, 2- and 4-digit years | ✅ |
| Multi-line messages, captions, deleted / edited / "media omitted" messages | ✅ |

Dates are read day-first (dd/mm) by default. US-style (mm/dd) exports are detected automatically.

---

## 🚀 Getting Started

### 1. Export a chat from WhatsApp

- **Android**: open the group → **⋮** → **More** → **Export chat** → **Include media**.
- **iPhone**: open the group → tap the group name → **Export Chat** → **Attach Media**.

Save the `.zip` file. Do this for each group you want to view.
*(Menu names can change between WhatsApp versions.)*

### 2. Get the viewer

Download [`chat-export-viewer.html`](chat-export-viewer.html). That single file is the whole app.

### 3. Open it

#### 💻 Computer – Chrome or Edge (recommended, tested)

1. Put `chat-export-viewer.html` next to your exports.
2. Double-click it to open it in Chrome or Edge.
3. Click **Choose .zip / .txt files** and pick one or many `.zip` files.
   Or use **Choose a folder** / **Open export folder** to load a whole folder (sub-folders included).
4. You can also drag and drop `.zip` files or folders onto the page.

#### 🤖 Android – Chrome

1. Copy `chat-export-viewer.html` to your phone (for example into **Download**).
2. In your **Files** app, tap the file and open it with **Chrome** (not "HTML Viewer").
3. Tap **Choose .zip / .txt files** and select your exported `.zip` files.
   If the `.zip` files look greyed out, tap **".zip files greyed out? Choose any file instead"**.
4. Tap a group to open it. Use the back arrow or the phone's Back button to return.

> When Chrome opens a file from phone storage it may not allow the page to save data.
> If you see a yellow note saying chats can't be saved, the viewer still works – you just pick the `.zip` files again next time.

#### 🍎 iPhone – Safari

The viewer works in Safari on iPhone. **But iPhone cannot open a local `.html` file from the Files app** (Files only shows a preview). So on iPhone, open it from a web address:

1. **From a computer on the same Wi-Fi**: in the folder with the html file run
   ```bash
   python3 -m http.server 8000
   ```
   then open `http://<your-computer-ip>:8000/chat-export-viewer.html` in Safari on the iPhone.
2. Tap **Choose .zip / .txt files** and pick the exports from the iPhone's Files.

The computer only delivers the page. Your chats are still read **on the iPhone only**.

See [HOW-TO-OPEN.txt](HOW-TO-OPEN.txt) for the same steps in plain text.

### 4. Use it

- 🔍 Top search box: search group names **and** every message in every chat.
- In a chat: **🔍** search this chat · **📅** jump to a date · **⋮** filters, stats, "Who is me?", remove from viewer.
- Tap a sender's name → **This is me**.
- Tap a photo to view it full screen. Tap a PDF to open it.

---

## 📲 Install as an app

Open the live app at **[me-rk.github.io/chat-export-viewer](https://me-rk.github.io/chat-export-viewer/)** once, and you can install it like a normal app. After that it opens from your home screen or app list and **works offline**.

| Device | How to install |
|---|---|
| **Android (Chrome)** | Menu **⋮** → **Install app** (or **Add to Home screen**). You may also see an **Install** button inside the viewer. |
| **iPhone / iPad (Safari)** | Tap **Share** → **Add to Home Screen**. (Only Safari shows this option.) |
| **Desktop (Chrome / Edge)** | Click the **install icon** at the right end of the address bar, or menu → **Install Chat Export Viewer**. |

- Only the app itself (the page and its icons) is saved for offline use. **Your chats are never uploaded or put in that cache.**
- Chats you add stay in this device's browser storage, as before. On iPhone, the installed app has its **own** storage, so add your `.zip` files again there.
- The downloaded `chat-export-viewer.html` still works as a single file from your computer. The install option only appears on the web address.
- New versions arrive the next time you open the app while online.

---

## 🖥️ Compatibility

| Browser | Status |
|---|---|
| Chrome / Edge (Windows, macOS, Linux) | ✅ Tested. Folder picker supported |
| Chrome on Android | ✅ Tested in phone emulation. Real-device check pending |
| Safari on iPhone | ✅ Tested in WebKit emulation. Must be opened from a web address (see above) |
| Firefox | ✅ File and folder selection. No "Open export folder" button |
| Safari on Mac | ✅ File selection |

Opened from a local file (`file://`) or from a local web server – both work in Chrome/Edge.

---

## 🔒 Privacy & Security

- **Nothing is uploaded.** All reading, unzipping and searching happens inside your browser.
- **No network access.** A strict Content Security Policy blocks the page from contacting any server. No CDN, no analytics, no fonts from the web.
- **Your files are never changed.** The viewer only reads them.
- **Remove from viewer** deletes only the copy saved in your browser (IndexedDB). Your `.zip` files stay as they are.
- Saved chats stay on this device, in this browser. Clearing site data removes them.
- **Installed / offline mode** (web address only): a small service worker saves just the app's own files (HTML, icons, manifest) so it can open offline. It never sees or stores your chats, and it makes no other network requests.

More detail: [PRIVACY.md](PRIVACY.md) · Safe-use tips: [GUIDELINES.md](GUIDELINES.md)

---

## ⚠️ Known Limits

- 🎤 **Voice notes (.opus)**: some iPhones / older Safari can't play them. The viewer then shows a **Save** link so you can play the file in another app.
- 🍎 **iPhone storage**: iOS may delete saved website data when storage is low or the site isn't used for a while. Just add the `.zip` files again.
- 🤖 **Android from Files app**: saving chats may not be allowed in that mode (see above).
- 🔐 **Password-protected zips** are not supported.
- 📄 Each chat's text file is read in one go – fine for normal exports.
- 📱 Phone behaviour was tested with browser emulation; testing on real phones is still welcome.
- 🧪 Other apps (Telegram, Signal, …) are **not** supported in v1.

---

## 🛠️ Troubleshooting

| Problem | Fix |
|---|---|
| `.zip` files are greyed out in the phone picker | Tap **".zip files greyed out? Choose any file instead"** |
| "No supported chat export found" | Make sure it is a WhatsApp export: the `.zip` must contain `WhatsApp Chat with ….txt` or `_chat.txt` |
| Photos show "File not in this export" | The chat was exported **without media**, or the file is missing from the zip |
| Voice note won't play | Tap **Save** and open it in a music/voice app (common on iPhone) |
| Chats are gone after a while | The browser cleared site data. Add the `.zip` files again |
| Yellow "won't let the page save chats" note | Your browser blocks storage for local files. Use it as-is, or open it from a local web server |
| My messages are on the left | Tap your name in any bubble → **This is me** |

---

## 🧩 How It Works (for developers)

- **One HTML file**, vanilla JavaScript and CSS. No framework, no build step needed to use it.
- **Zip reading**: a small built-in reader that opens only the needed files inside each zip, with the browser's `DecompressionStream` and [fflate](https://github.com/101arrowz/fflate) (MIT) as fallback – embedded, not loaded from a CDN.
- **Parsing** in a Web Worker (falls back to the main thread).
- **Storage**: IndexedDB for chats and media blobs (in-memory fallback if blocked).
- **Format registry** (`src/formats.js`): each chat format = detect + parse + group name. v1 registers WhatsApp only, so new formats can be added later without touching the UI.

```
chat-export-viewer.html   ← the app (built file, ready to use)
index.html                ← identical copy, served by GitHub Pages
manifest.webmanifest      ← install-as-app info (name, icons, colours)
sw.js                     ← service worker: offline copy of the app files only
icons/                    ← app icons (made with tools/make_icons.py)
src/                      ← source: parser.js, formats.js, zip.js, app.js, pwa.js, style.css, body.html
tools/build.py            ← inlines src/ + fflate into chat-export-viewer.html and index.html
tests/parser.test.js      ← parser tests (synthetic data only)
examples/                 ← made-up demo exports
docs/screenshots/         ← screenshots of the demo exports
docs/og-image.png         ← link-preview image (made with tools/make_og_image.py)
```

Build and test:

```bash
npm install          # fetches fflate (dev only)
npm test             # parser tests
npm run build        # rebuilds chat-export-viewer.html and index.html
# Releasing: bump VERSION in tools/build.py AND sw.js (the build checks they match)
```

---

## 🤝 Contributing

Contributions are welcome! Please read [CONTRIBUTING.md](CONTRIBUTING.md) and [GUIDELINES.md](GUIDELINES.md) first.

> ⚠️ **Never include real chat exports, real names or screenshots of real chats in issues or pull requests.** Use the demo files in `examples/` or make your own fake ones.

---

## 📄 License

Chat Export Viewer is licensed under the MIT License. See the [LICENSE](LICENSE) file for details.

## 📦 Third-Party Software

- **fflate** – [github.com/101arrowz/fflate](https://github.com/101arrowz/fflate) – MIT License. License text: [`third-party-licenses/fflate-LICENSE.txt`](third-party-licenses/fflate-LICENSE.txt)

WhatsApp is a trademark of WhatsApp LLC / Meta Platforms, Inc. It is used here only to describe which export format is supported.

## 👤 Author

**Rithik Krisna M** ([@me-RK](https://github.com/me-RK))

## 📜 Version History

- **v1.2.0** (2026):
  ```
  ℹ️ Small "About" screen (menu or the "Made by Rithik Krisna" line): version, GitHub, bug report, license
  📤 "Share this app" in the menu – shares the public link only, never your chats
  🔗 Link preview (Open Graph / Twitter card) when the app link is shared
  👣 Small "Made by Rithik Krisna · GitHub" line at the bottom of the chat list
  ```

- **v1.1.0** (2026):
  ```
  📲 Installable web app (PWA): Add to Home Screen / Install app on Android, iPhone and desktop
  📴 Works offline after the first visit (only the app files are cached, never your chats)
  🔔 Small dismissible "Install" hint inside the viewer
  🖼️ New app icons
  📄 The single downloadable file still works from disk as before
  ```

- **v1.0.0** (2026):
  ```
  🎉 Initial release
  💬 WhatsApp chat export viewer (.zip / unzipped folder / .txt, Android + iPhone formats)
  🖼️ Inline photos, stickers, videos, voice notes and documents
  🔍 Search in one chat or all chats, filters, jump to date
  📊 Chat stats: per person, per day, active hours, top words
  📱 Phone-first layout, dark/light theme, saved in the browser
  🔒 Offline, no upload, strict Content Security Policy
  ```
