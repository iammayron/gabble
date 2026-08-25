import {
  app,
  BrowserWindow,
  shell,
  type HandlerDetails,
  type WindowOpenHandlerResponse,
} from "electron";
import path from "path";
import { store } from "./config.js";
import { GOOGLE_CHAT_URL, USER_AGENT } from "./constants.js";
import {
  isGoogleUrl,
  isGoogleWidget,
  isGoogleEmbedUrl,
  isMeetUrl,
  isPlaceholderWindowUrl,
  canOpenExternal,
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
      autoplayPolicy: "no-user-gesture-required",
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

  attachWindowOpenHandling(mainWindow.webContents);

  // Block main-frame navigation to non-Google URLs — programmatic redirects stay in-app.
  // User-clicked external links go through setWindowOpenHandler (target=_blank / window.open).
  // Meet Join is an iframe overlay (pip_frame) — never let it replace the Chat window.
  mainWindow.webContents.on("will-navigate", (event, url) => {
    if (isMeetUrl(url) || !isGoogleUrl(url)) {
      event.preventDefault();
    }
  });

  mainWindow.webContents.on("will-redirect", (event, url) => {
    if (isMeetUrl(url)) event.preventDefault();
  });

  // Block iframe navigation to non-Google URLs silently.
  // Embed allowlist is wider than isGoogleUrl: Drive/Docs previews and the Meet
  // mini player (meet.google.com/call) must load in iframes, but must not navigate
  // the main window away from Chat.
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

function openExternal(url: string): void {
  if (canOpenExternal(url)) {
    void shell.openExternal(url);
  }
}

function closeWindow(win: BrowserWindow): void {
  if (!win.isDestroyed()) win.close();
}

const MEET_WINDOW_OPTIONS: Electron.BrowserWindowConstructorOptions = {
  title: "Meet",
  width: 960,
  height: 640,
  minWidth: 400,
  minHeight: 300,
};

function onWindowOpen({ url }: HandlerDetails): WindowOpenHandlerResponse {
  if (isGoogleWidget(url)) return { action: "deny" };

  // Chat's Join / pop-out often window.open()'s a blank window, then sets location
  // to Meet. Denying the placeholder swallows the click.
  if (isPlaceholderWindowUrl(url)) {
    return {
      action: "allow",
      overrideBrowserWindowOptions: { ...MEET_WINDOW_OPTIONS, show: false },
    };
  }

  // Pop-out from the mini player, or a Meet link opened in a new window.
  if (isMeetUrl(url)) {
    return {
      action: "allow",
      overrideBrowserWindowOptions: { ...MEET_WINDOW_OPTIONS, show: true },
    };
  }

  if (isGoogleUrl(url)) {
    mainWindow?.loadURL(url);
    return { action: "deny" };
  }

  openExternal(url);
  return { action: "deny" };
}

function attachPlaceholderWindowRouting(childWindow: BrowserWindow): void {
  const onDestination = (url: string, event?: { preventDefault: () => void }) => {
    if (isPlaceholderWindowUrl(url)) return;

    if (isGoogleWidget(url)) {
      event?.preventDefault();
      closeWindow(childWindow);
      return;
    }

    if (isMeetUrl(url) || isGoogleUrl(url)) {
      if (!childWindow.isDestroyed()) {
        if (isMeetUrl(url)) childWindow.setTitle("Meet");
        childWindow.show();
      }
      return;
    }

    event?.preventDefault();
    openExternal(url);
    closeWindow(childWindow);
  };

  onDestination(childWindow.webContents.getURL());
  childWindow.webContents.on("will-navigate", (event, url) => onDestination(url, event));
  childWindow.webContents.on("will-redirect", (event, url) => onDestination(url, event));

  setTimeout(() => {
    if (!childWindow.isDestroyed() && !childWindow.isVisible()) {
      childWindow.close();
    }
  }, 15000);
}

function attachWindowOpenHandling(contents: Electron.WebContents): void {
  contents.setWindowOpenHandler(onWindowOpen);
  contents.on("did-create-window", (childWindow, details) => {
    childWindow.webContents.setUserAgent(USER_AGENT);
    attachWindowOpenHandling(childWindow.webContents);
    if (isPlaceholderWindowUrl(details.url) || !childWindow.isVisible()) {
      attachPlaceholderWindowRouting(childWindow);
    }
  });
}
