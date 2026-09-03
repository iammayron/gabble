<div align="center">
  <img src="resources/icons/icon.png" width="128" height="128" alt="Gabble icon" />

  # Gabble

  **Google Chat without the browser tab.**

  *A fast, native-feeling desktop client for Google Chat — because you deserve a real app.*

  <a href="https://www.buymeacoffee.com/iammayron" target="_blank"><img src="resources/buy-me-a-pizza.png" alt="Buy me a pizza" height="60" /></a>
</div>

---

## The idea

Google Chat is great. Living in a browser tab is not.

Gabble wraps Google Chat in a proper desktop app — so you get native notifications that actually work, a dock badge for unread messages, keyboard shortcuts that feel right, and a window that remembers where you left it. No browser distractions, no "which tab is Chat again?", no PWA install prompts.

The name? *Gabble* — to talk rapidly. Sounds a bit like Google, means exactly what a chat app should do.

---

## Features

- **Native notifications** — intercepts Google Chat notifications and routes them through the OS. On macOS, uses time-sensitive alerts that can bypass Focus and Do Not Disturb.
- **Dock badge** — unread count shown on the app icon at all times
- **Keyboard shortcuts** — navigate conversations, search, go home, new DMs — all from the keyboard
- **Meet calls in Chat** — Join opens a mini player overlay in the window, like Chrome. Other non-Chat links open in your browser
- **Window state persistence** — remembers position, size, and maximized state between sessions
- **Single instance** — launching again focuses the existing window instead of opening a second one
- **Open at login** — optional auto-start with your system
- **macOS + Windows** — one codebase, both platforms

---

## Install

### macOS

**Homebrew (recommended)**

```bash
brew install --cask iammayron/tap/gabble
xattr -dr com.apple.quarantine /Applications/Gabble.app
```

Gabble isn't signed with a paid Apple Developer ID, so macOS quarantines it. The `xattr` step clears that so the app launches. Update later with `brew upgrade`.

**Manual**

1. Download `Gabble-x.x.x-arm64.dmg` from the [releases page](https://github.com/iammayron/gabble/releases)
2. Open the DMG and drag **Gabble** into **Applications**
3. **First launch — Gatekeeper will block it** (app is not signed by Apple)

   **Option A — System Settings:**
   - Open **System Settings → Privacy & Security**
   - Scroll to the security section
   - Click **Open Anyway** next to Gabble
   - Click **Open** in the confirmation dialog

   **Option B — Terminal:**
   ```bash
   xattr -dr com.apple.quarantine /Applications/Gabble.app
   ```
   Then open Gabble normally.

4. On first launch, click **Allow** when macOS asks for notification permission

### Windows

1. Download `GabbleSetup.exe` from the [releases page](https://github.com/iammayron/gabble/releases)
2. Run the installer
3. **Windows Defender SmartScreen may warn** — app is unsigned
   - Click **More info**
   - Click **Run anyway**
4. Gabble installs and opens automatically

---

## Keyboard Shortcuts

| Shortcut | Action |
|---|---|
| `Cmd/Ctrl+Q` | Quit |
| `Cmd/Ctrl+W` | Hide window |
| `Cmd/Ctrl+Shift+G` | Show Gabble |
| `Cmd/Ctrl+[` | Back |
| `Cmd/Ctrl+]` | Forward |
| `Cmd/Ctrl+R` | Reload |
| `Cmd/Ctrl+Shift+R` | Force Reload (ignore cache) |
| `Cmd/Ctrl+F` | Search |
| `Cmd/Ctrl+Shift+H` | Home |
| `Cmd/Ctrl+Shift+N` | New Direct Message |
| `Cmd/Ctrl+Shift+[` | Previous Conversation |
| `Cmd/Ctrl+Shift+]` | Next Conversation |

---

## Build from Source

### Requirements

- [Node.js](https://nodejs.org) 18+
- [pnpm](https://pnpm.io) (`npm install -g pnpm`)

### Steps

```bash
git clone https://github.com/iammayron/gabble.git
cd gabble
pnpm install
pnpm start        # development mode
pnpm make         # build distributable
```

Output lands in `out/make/`.

---

## License

MIT

---

<div align="center">
  <sub>Built with craft, curiosity, and mild frustration at browser tabs.</sub>
  <br/>
  <sub>By <a href="https://mayronalves.com">Mayron Alves</a> — software engineer turning curious ideas into shipped, useful software.</sub>
  <br/><br/>
  <a href="https://www.buymeacoffee.com/iammayron" target="_blank"><img src="resources/buy-me-a-pizza.png" alt="Buy me a pizza" height="60" /></a>
</div>
