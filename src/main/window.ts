import { app, BrowserWindow, shell } from "electron";
import path from "path";
import { store } from "./config.js";
import { GOOGLE_CHAT_URL, USER_AGENT } from "./constants.js";
import {
  isGoogleUrl,
  isGoogleWidget,
  isGoogleEmbedUrl,
  shouldRedirectToChat,
} from "./url-routing.js";

let mainWindow: BrowserWindow | null = null;

export function getMainWindow(): BrowserWindow | null {
  return mainWindow;
}

export function createMainWindow(): BrowserWindow {
  const bounds = store.get("windowBounds");

  mainWindow = new BrowserWindow({
    width: bounds.width,
    height: bounds.height,
    x: bounds.x,
    y: bounds.y,
    minWidth: 400,
    minHeight: 300,
    title: "Gabble",
    show: false,
    titleBarStyle: "default",
    webPreferences: {
      preload: path.join(__dirname, "../preload/index.js"),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: false,
      spellcheck: store.get("spellCheck"),
    },
  });

  mainWindow.webContents.setUserAgent(USER_AGENT);
  if (process.platform === "darwin") {
    mainWindow.setRepresentedFilename("");
  }
  mainWindow.loadURL(GOOGLE_CHAT_URL);

  mainWindow.once("ready-to-show", () => {
    if (bounds.isMaximized) {
      mainWindow?.maximize();
    }
    mainWindow?.show();
    mainWindow?.focus();
    if (process.platform === "darwin") {
      app.focus({ steal: true });
    }
  });

  mainWindow.webContents.setWindowOpenHandler(({ url }) => {
    if (isGoogleWidget(url)) return { action: "deny" };
    if (isGoogleUrl(url)) {
      mainWindow?.loadURL(url);
      return { action: "deny" };
    }
    shell.openExternal(url);
    return { action: "deny" };
  });

  // Block main-frame navigation to non-Google URLs — programmatic redirects stay in-app.
  // User-clicked external links go through setWindowOpenHandler (target=_blank / window.open).
  mainWindow.webContents.on("will-navigate", (event, url) => {
    if (!isGoogleUrl(url)) {
      event.preventDefault();
    }
  });

  // Block iframe navigation to non-Google URLs silently.
  // Embed allowlist is wider than isGoogleUrl: Drive/Docs previews must load in
  // iframes, but must not navigate the main window away from Chat.
  mainWindow.webContents.on("will-frame-navigate", (event) => {
    if (!event.isMainFrame && !isGoogleEmbedUrl(event.url)) {
      event.preventDefault();
    }
  });

  mainWindow.webContents.on("did-navigate", (_event, url) => {
    if (shouldRedirectToChat(url)) {
      setTimeout(() => {
        mainWindow?.loadURL(GOOGLE_CHAT_URL);
      }, 500);
    }
  });

  mainWindow.on("page-title-updated", (event) => {
    event.preventDefault();
  });

  const saveBounds = debounce(() => {
    if (!mainWindow || mainWindow.isDestroyed()) return;
    const isMaximized = mainWindow.isMaximized();
    if (!isMaximized) {
      const [x, y] = mainWindow.getPosition();
      const [width, height] = mainWindow.getSize();
      store.set("windowBounds", { x, y, width, height, isMaximized });
    } else {
      store.set("windowBounds.isMaximized", true);
    }
  }, 500);

  mainWindow.on("resize", saveBounds);
  mainWindow.on("move", saveBounds);

  mainWindow.on("closed", () => {
    mainWindow = null;
  });

  return mainWindow;
}

export function showMainWindow(): void {
  if (!mainWindow) return;
  mainWindow.show();
  mainWindow.focus();
}

function debounce<T extends (...args: unknown[]) => void>(
  fn: T,
  ms: number
): (...args: Parameters<T>) => void {
  let timer: ReturnType<typeof setTimeout>;
  return (...args: Parameters<T>) => {
    clearTimeout(timer);
    timer = setTimeout(() => fn(...args), ms);
  };
}
