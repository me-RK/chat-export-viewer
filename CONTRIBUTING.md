# 🤝 Contributing to Chat Export Viewer

Thanks for helping! Bug reports, ideas and pull requests are welcome.

## ⚠️ Privacy first

**Never share real chat exports.** Do not attach real `.zip` / `.txt` exports, real names, phone numbers or screenshots of real chats to issues or pull requests.
To show a problem, use the files in [`examples/`](examples/) or make a small **fake** export that copies only the *format* (for example `01/02/24, 1:00 pm - Alice: hello`).
Pull requests that contain real chat data will be closed.

## 🐛 Reporting a bug

Please include:
- Device and browser (e.g. "Pixel 7, Chrome 131" or "Windows 11, Edge")
- How you opened the app (double-clicked file, Files app, local web server)
- What you did, what you expected, what happened
- A **fake** sample line that shows the format, if it's a parsing problem

## 🔧 Making a change

1. **Fork** the repository
2. **Create a branch**
   ```bash
   git checkout -b feature/short-description
   ```
3. **Set up and make your change** in `src/`
   ```bash
   npm install
   ```
4. **Test and build**
   ```bash
   npm test
   npm run build
   ```
   Then open `chat-export-viewer.html` and try the files in `examples/` (phone-sized and desktop).
5. **Commit** with a clear message
   ```bash
   git commit -m "Add: short description"
   ```
6. **Push** to your fork and **open a Pull Request** describing what changed and how you tested it.

## ✅ Pull request checklist

- [ ] No real chat data, names, numbers or screenshots anywhere in the PR
- [ ] `npm test` passes
- [ ] `chat-export-viewer.html` rebuilt with `npm run build`
- [ ] Still works offline – no new network requests, CSP unchanged
- [ ] Works on a phone-sized screen
- [ ] Follows [GUIDELINES.md](GUIDELINES.md)

## 📄 License

By contributing, you agree that your contributions are licensed under the [MIT License](LICENSE).
