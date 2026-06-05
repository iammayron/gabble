# Google Chat Standalone — Architecture Plan

## Overview

An Electron-based desktop wrapper for Google Chat (`chat.google.com`) targeting macOS first, with Windows support planned. The app provides native OS integration that the PWA lacks: menubar tray icon with badge, native notifications that can bypass DND, and proper window management.

**Prior art:** [ankurk91/google-chat-electron](https://github.com/ankurk91/google-chat-electron) (archived 2022). We'll build from scratch with modern Electron (v33+), TypeScript, and a native Swift module for advanced notification control.

---

## Tech Stack

| Layer | Choice | Why |
|---|---|---|
| Framework | Electron 33+ | Chromium wrapper, mature Tray/Notification APIs, cross-platform |
| Language | TypeScript | Type safety across main/renderer/preload |
| Build tool | electron-forge | Modern, first-party tooling, supports universal macOS builds |
| Native module | Swift (via node-swift or CLI bridge) | Required for `UNUserNotificationCenter` with `interruptionLevel` |
| Package manager | pnpm | Fast, strict |
| Linting | ESLint + Prettier | Standard |

---

## Project Structure

```
google-chat-standalone/
├── src/
│   ├── main/                    # Main process (Node.js)
│   │   ├── index.ts             # App entry point, lifecycle
│   │   ├── window.ts            # BrowserWindow creation & state
│   │   ├── tray.ts              # Tray icon, context menu, badge
│   │   ├── ipc-handlers.ts      # IPC message handlers
│   │   ├── notifications.ts     # Notification routing (web → native)
│   │   ├── config.ts            # Persistent settings (electron-store)
│   │   └── features/
│   │       ├── single-instance.ts
│   │       ├── open-at-login.ts
│   │       ├── external-links.ts
│   │       ├── online-check.ts
│   │       └── auto-update.ts
│   ├── preload/
│   │   └── index.ts             # Context bridge: intercept notifications, DOM observers
│   ├── renderer/
│   │   └── inject.css           # Minor CSS overrides for the web app
│   └── native/                  # Swift native module (macOS only)
│       ├── NotificationHelper.swift
│       └── binding.gyp          # or Package.swift
├── resources/
│   ├── icons/
│   │   ├── icon.icns            # macOS app icon
│   │   ├── icon.ico             # Windows app icon
│   │   ├── tray.png             # Menubar icon (template image, 16x16 @2x)
│   │   ├── tray-unread.png      # Menubar icon with badge
│   │   └── tray-offline.png     # Greyed out tray icon
│   └── sounds/
│       └── notification.aiff    # Custom notification sound
├── forge.config.ts              # electron-forge config
├── tsconfig.json
├── package.json
└── README.md
```

---

## Core Architecture

### 1. Main Process (`src/main/`)

**App Lifecycle (`index.ts`)**
- Enforce single instance via `app.requestSingleInstanceLock()`
- On second instance launch → focus existing window
- Register IPC handlers before creating window
- Initialize tray after `app.whenReady()`

**Window Management (`window.ts`)**
- Single `BrowserWindow` loading `https://chat.google.com`
- Persist window position/size using `electron-store`
- Restore on launch, save on move/resize (debounced)
- `close` event intercepted → hide window instead of quitting (minimize to tray)
- Actual quit only via tray menu "Quit" or `Cmd+Q`
- User-agent override to avoid Google blocking embedded browsers

**Tray Icon (`tray.ts`)**
- macOS: template image in menubar (16x16 @2x, dark/light mode auto)
- Three states: normal, unread (dot/badge), offline (greyed)
- Left-click: toggle window show/hide
- Right-click (or click on macOS): context menu:
  ```
  ─────────────────────
  ● Available
  ○ Do Not Disturb
  ○ Away
  ─────────────────────
  Pause notifications ▸  ┌─────────────────────┐
                         │ 30 minutes           │
                         │ 1 hour               │
                         │ 2 hours              │
                         │ Until tomorrow       │
                         │ Until next week      │
                         │ Custom...            │
                         └─────────────────────┘
  ✓ Notifications active  (or: Paused until 3:30 PM)
  ─────────────────────
  Open Google Chat
  ─────────────────────
  Quit
  ─────────────────────
  ```

  When paused, a timer runs in the main process. On expiry, notifications resume automatically and the tray menu label updates. "Custom..." opens a small native dialog (or a renderer-based picker) for arbitrary duration.

### 2. Preload Scripts (`src/preload/`)

The preload script bridges the web page and the main process via `contextBridge`.

**Notification Interception:**
```typescript
// Override the web Notification constructor
const OriginalNotification = window.Notification;
window.Notification = class extends OriginalNotification {
  constructor(title: string, options?: NotificationOptions) {
    // Don't show web notification — forward to main process for native handling
    ipcRenderer.send('notification:show', { title, body: options?.body, tag: options?.tag });
    super(title, { ...options, silent: true }); // silent to prevent double sound
  }
};
```

**Unread Count Monitoring:**
```typescript
// Observe the page title or favicon for unread indicators
const observer = new MutationObserver(() => {
  const title = document.title;
  const unreadMatch = title.match(/\((\d+)\)/);
  const count = unreadMatch ? parseInt(unreadMatch[1]) : 0;
  ipcRenderer.send('badge:update', count);
});
observer.observe(document.querySelector('title')!, { childList: true });
```

**Exposed API (via contextBridge):**
```typescript
contextBridge.exposeInMainWorld('gchat', {
  onStatusChange: (callback) => ipcRenderer.on('status:changed', callback),
  getConfig: () => ipcRenderer.invoke('config:get'),
});
```

### 3. Native Notification Module (`src/native/`)

**Why native?** Electron's built-in `Notification` API doesn't support macOS interruption levels. To bypass DND, we need `UNUserNotificationCenter` with `.timeSensitive` or `.critical` interruption level.

**Approach:** A small Swift CLI or native Node addon that the main process spawns/calls:

```swift
import UserNotifications

func sendNotification(title: String, body: String, sound: String?, bypassDND: Bool) {
    let content = UNMutableNotificationContent()
    content.title = title
    content.body = body
    
    if bypassDND {
        content.interruptionLevel = .timeSensitive
    }
    
    if let soundName = sound {
        content.sound = UNNotificationSound(named: UNNotificationSoundName(rawName: soundName))
    } else {
        content.sound = .default
    }
    
    let request = UNNotificationRequest(
        identifier: UUID().uuidString,
        content: content,
        trigger: nil // immediate
    )
    
    UNUserNotificationCenter.current().add(request)
}
```

**Integration options (in priority order):**
1. **Swift CLI tool** — simplest. Compile a small Swift binary, ship it in the app bundle, call via `child_process.execFile()`. No native module compilation headaches.
2. **node-swift** — lets you call Swift directly from Node. More elegant but adds build complexity.
3. **Objective-C native addon** — traditional `node-gyp` addon. Works but more boilerplate.

**Recommendation:** Start with option 1 (Swift CLI). It's the fastest to ship and easiest to debug. Upgrade to option 2 if performance matters (it won't for notifications).

**Important:** `.timeSensitive` notifications require the app to have the "Time Sensitive Notifications" entitlement in its `Info.plist`. The app must be code-signed. `.critical` requires explicit Apple approval (entitlement request) — we should use `.timeSensitive` which users can enable in System Settings without Apple approval.

### 4. Notification Flow

```
Google Chat web app fires Notification constructor
  → Preload script intercepts it
  → Sends IPC message to main process with title/body/tag
  → Main process checks:
      - Is notifications paused? (notificationsPausedUntil > now) → drop
      - Is it a DM vs. room? → check user preferences
  → Calls native Swift helper with appropriate interruptionLevel
  → macOS shows native notification (bypasses DND if .timeSensitive)
  → User clicks notification
  → Main process receives click callback
  → Focuses window + navigates to the specific chat (via IPC to renderer)
```

### 5. Settings & Persistence

Using `electron-store` for user preferences:

```typescript
interface AppConfig {
  openAtLogin: boolean;          // default: false
  minimizeToTray: boolean;       // default: true (always on for now)
  bypassDND: boolean;            // default: true
  notificationSound: string;     // default: 'default'
  status: 'available' | 'dnd' | 'away';  // default: 'available'
  windowBounds: Rectangle;       // persisted on move/resize
  spellCheck: boolean;           // default: true
  notificationsPausedUntil: number | null;  // epoch ms, null = active
}
```

---

## Build & Distribution

### macOS

- **electron-forge** with `@electron-forge/maker-dmg` for `.dmg` installer
- **Universal binary** (arm64 + x64) via `--arch=universal`
- **Code signing** required for:
  - Notifications to work properly
  - Gatekeeper to not block the app
  - Auto-update via `electron-updater`
- **Notarization** via `@electron/notarize`
- **Entitlements:**
  ```xml
  <key>com.apple.developer.usernotifications.time-sensitive</key>
  <true/>
  ```
- **Auto-update:** `electron-updater` checking GitHub Releases

### Windows (future)

- `@electron-forge/maker-squirrel` or NSIS
- Notifications via standard Electron `Notification` API (no DND bypass needed — Windows handles this differently)

---

## Key Technical Decisions

### Google blocking embedded browsers
Google sometimes blocks sign-in from embedded Chromium instances. Mitigations:
1. Spoof user-agent to match latest Chrome
2. Set `partition` to persist cookies across sessions
3. If Google blocks: open auth in a separate `BrowserWindow` with `nativeWindowOpen: true`, or fall back to opening the system browser for OAuth then passing the session back

### Unread count detection
Google Chat doesn't have a public API for unread counts. Two strategies:
1. **Title observer** — Google Chat updates the tab title with `(N)` for unread messages. Simple and reliable.
2. **Favicon observer** — the favicon changes when there are unreads. Backup signal.
3. **Service Worker interception** — intercept push messages. More complex, may break.

**Recommendation:** Start with title observer. It's what the prior art used and it works.

### Notification click → navigate to chat
When the preload intercepts a notification, capture the `tag` or any identifier. On notification click, use IPC to tell the renderer to click the corresponding chat element or navigate to the URL associated with that notification.

---

## Implementation Phases

### Phase 1 — MVP (target: 1-2 weeks)
- [ ] Scaffold Electron + TypeScript + electron-forge
- [ ] BrowserWindow loading chat.google.com with user-agent spoofing
- [ ] Single instance enforcement
- [ ] Tray icon (show/hide window, quit)
- [ ] Close → minimize to tray
- [ ] Window state persistence
- [ ] External links open in default browser

### Phase 2 — Notifications (target: 1 week)
- [ ] Preload notification interception
- [ ] Native Swift CLI for macOS notifications
- [ ] DND bypass via `.timeSensitive` interruptionLevel
- [ ] Custom notification sounds
- [ ] Notification click → focus specific chat
- [ ] Unread badge on tray icon

### Phase 3 — Polish (target: 1 week)
- [ ] Tray context menu (status, mute, quit)
- [ ] Settings persistence (electron-store)
- [ ] Open at login
- [ ] Online/offline detection with retry
- [ ] App menu (About, Preferences, standard Edit menu for copy/paste)
- [ ] Keyboard shortcuts (Cmd+F for search, Cmd+, for prefs)

### Phase 4 — Distribution
- [ ] Code signing + notarization
- [ ] DMG packaging
- [ ] Auto-update via GitHub Releases
- [ ] Homebrew cask formula

### Phase 5 — Windows (future)
- [ ] NSIS or Squirrel installer
- [ ] Windows notification integration
- [ ] System tray adaptation
- [ ] CI for cross-platform builds

---

## Open Questions

1. **Google sign-in blocking** — need to test whether current Google Chat allows Electron-embedded sign-in or if we need a workaround. The archived project hit this issue (#52).
2. **App Store distribution** — do we want to distribute via Mac App Store? Adds sandboxing constraints but easier discovery.
3. **Homebrew tap vs cask** — cask is easier for users but requires formula maintenance.
4. **Notification grouping** — should we group notifications by space/room, or show each individually?
