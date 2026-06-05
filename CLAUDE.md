# Gabble — Claude Instructions

## What this is

Electron 38 + Vite + electron-forge wrapper around `https://chat.google.com`. No custom renderer — the web app runs inside a BrowserWindow with a custom user agent so Google Chat treats it as Chrome.

Stack: TypeScript, electron-forge, pnpm, Vitest for tests.

## Commands

```bash
pnpm start          # dev (hot-reload, opens DevTools port 9222)
pnpm test           # run unit tests (Vitest)
pnpm test:watch     # watch mode
pnpm make           # build DMG + zip (macOS) or Squirrel installer (Windows)
pnpm publish        # push out/make/ artifacts to GitHub Releases (draft)
```

Build output lands in `out/make/`.

## Architecture

```
src/main/
  index.ts              # app entry — single-instance, app lifecycle
  window.ts             # BrowserWindow setup, URL routing (uses url-routing.ts)
  url-routing.ts        # pure: isGoogleUrl, isGoogleWidget, shouldRedirectToChat
  config.ts             # electron-store typed config (windowBounds, spellCheck, etc.)
  constants.ts          # URLs, IPC channel names
  notifications.ts      # native Notification wrapper + first-launch permission request
  ipc-handlers.ts       # IPC: notification:show, badge:update
  features/
    app-menu.ts         # macOS menu bar (Gabble, Edit, Navigate, Window, Help)
    auto-update.ts      # Squirrel.Mac (signed) / GitHub API dialog (unsigned) / Squirrel.Windows
    open-at-login.ts    # setLoginItemSettings wrapper
    online-check.ts     # periodic connectivity check
    single-instance.ts  # app.requestSingleInstanceLock
src/preload/
  index.ts              # contextBridge: notification interception, unread badge, platform
src/__tests__/
  url-routing.test.ts   # pure logic tests
  auto-update.test.ts   # compareSemver tests
resources/
  icons/icon.png        # 1024x1024 source
  icons/icon.icns       # macOS (all 10 sizes)
  icons/icon.ico        # Windows
```

## Key decisions — don't revert these

- **No tray icon.** macOS 26 Tahoe broke tray APIs. Tray is gone permanently.
- **No settings window.** Settings live in electron-store only, changed via IPC.
- **No renderer process.** The BrowserWindow loads `https://chat.google.com` directly — no local HTML.
- **URL routing split:** `setWindowOpenHandler` handles user-clicked links (opens externally). `will-navigate` only blocks non-Google navigations — it never calls `shell.openExternal`. This prevents programmatic redirects from opening browser tabs.
- **`page-title-updated` is prevented** so the title stays "Gabble" always.
- **`setRepresentedFilename("")`** called on macOS to prevent Electron proxy icon in title bar.
- **`__IS_SIGNED__`** compile-time flag baked by Vite — controls which auto-update path runs.
- **`CFBundleDisplayName` patched** via `plutil` in `postPackage` hook — electron-packager overwrites it otherwise.

## Tests

Only pure logic is tested. Electron glue (BrowserWindow, IPC, menus) is not mocked — that's just testing mocks.

```bash
pnpm test
```

To add a test: put it in `src/__tests__/`. Import the module directly — no Electron mocking needed for pure functions.

## Signing

See `docs/SIGNING.md` (gitignored — contains credentials).

## Publishing a release

See `docs/PUBLISH.md` (gitignored — contains GitHub token).

## What NOT to do

- Don't add `shell.openExternal` to `will-navigate` — breaks programmatic in-app navigation
- Don't restore the tray — it crashes on macOS 26
- Don't mock Electron in tests — write pure utility functions instead and test those
- Don't add `VIEW` menu — Google Chat keyboard shortcuts conflict
- Don't add `sandbox: true` to webPreferences — breaks preload script
