# 📘 Guidelines

Simple rules for **using** Chat Export Viewer safely, and for **working on** the project.

---

## 👤 For Users

### 🔐 Keep your chats private

- Chat exports contain **other people's messages, phone numbers and photos**. Treat them like private documents.
- **Don't upload chat exports to random websites** or "online chat viewers". You can't know what they keep.
- Chat Export Viewer **never uploads anything**. It works with no internet at all. You can turn on airplane mode and it still works.
- Only download `chat-export-viewer.html` from the official repository, so you know it hasn't been changed.

### 💾 Keep your backups

- Keep your original `.zip` exports in a safe place (for example a computer or your own cloud drive).
- The viewer **never changes or deletes** your files. "Remove from viewer" only removes the browser copy.
- Browser storage is **not a backup**. Phones (especially iPhone) can clear it when storage is low.

### 📱 Use it safely

- On a **shared computer or phone**, use **⋮ → Manage stored chats → Remove all from viewer** when you are done, or use a private/incognito window.
- If you share a screenshot, check that it doesn't show other people's private messages or numbers.
- Respect the people in the chat. Use exports for your own records, not to expose others.

### ✅ Quick tips

- Export **with media** to see photos, stickers, voice notes and videos.
- Tap your name → **This is me** so your messages show on the right.
- Use the top search box to search **all** chats at once.

---

## 🛠️ For the Project

### 🔒 Privacy rules (must follow)

1. **No network.** The app must never send chat content anywhere. Keep the Content Security Policy (`default-src 'none'`). No CDNs, web fonts, analytics or trackers.
2. **No logging of chat content.** Don't `console.log` message text, names or file contents.
3. **Read-only.** Never write to, rename or delete the user's files. The folder picker uses read mode only.
4. **No real data in the repo.** Never commit real exports, real names, phone numbers or screenshots of real chats – not in code, tests, issues or PRs. Use `examples/` (made-up data) only.
5. **Local storage only.** Saved data stays in the browser's IndexedDB on the user's device. "Remove from viewer" must fully delete that chat's messages and media.

### 🧩 Adding a new chat format (future)

v1 supports WhatsApp only. The code is ready for more formats through a small registry in `src/formats.js`:

```js
CEVFormats.register({
  id: 'myapp',                      // unique id
  label: 'MyApp',                   // shown in fallback names
  fileHint: /^MyApp export.*\.txt$/i, // which text file inside a zip/folder is the chat
  detect: function (text, fileName) { /* return true if this text is a MyApp export */ },
  parse: function (text) { /* return { messages, senders, subject, counts, format } */ },
  nameFromFile: function (fileName) { /* group name from file name */ },
  isMangled: function (name) { /* true if the file name lost characters */ }
});
```

Each message must use the shared shape:

| Field | Meaning |
|---|---|
| `t` | timestamp (ms, local time) |
| `d` | calendar date `YYYY-MM-DD` |
| `h`, `w` | hour (0–23), weekday (0 = Sunday) |
| `s` | sender name, or `null` for a system message |
| `b` | message text (may contain new lines) |
| `m` | attached media file name (optional) |
| `k` | kind: `text`, `image`, `sticker`, `video`, `audio`, `doc`, `omitted`, `deleted`, `system` |
| `e` | `1` if the message was edited |

Steps:
1. Add the parser in its own file under `src/` (pure JS, no DOM – it also runs in a Web Worker).
2. Register it in `src/formats.js`.
3. Add it to `tools/build.py` inside the `cev-formats` script block.
4. Add **synthetic** test exports to `examples/` and tests to `tests/`.
5. Only then mention the new format in the README and UI. Don't add "coming soon" buttons.

### 🎨 Code style

- Plain JavaScript (no framework), works in current Chrome, Edge, Safari and Firefox.
- The app must stay **one self-contained HTML file** after build. No runtime downloads.
- Mobile first: touch targets at least 44 px, 16 px inputs, no hover-only actions, safe-area insets.
- Keep text short and clear. Write for non-technical users.
- Escape all chat text before inserting it into the page (use the existing `esc()` helper).

### 🧪 Testing

- `npm test` must pass (parser tests, synthetic data only).
- After `npm run build`, open `chat-export-viewer.html` and load the files in `examples/`. Check: chat list, bubbles, photo, sticker, voice note, video, PDF, search, filters, stats, reload keeps chats.
- Check a phone-sized window (about 390 × 844) as well as desktop.
- Open DevTools → Network: there must be **no** requests except the page itself and `blob:` URLs.
