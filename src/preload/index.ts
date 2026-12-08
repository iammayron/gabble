import { contextBridge, ipcRenderer } from "electron";
import { IPC_CHANNELS } from "../main/constants.js";
import { showPasskeyWarning } from "./passkey-warning.js";

// Override the web Notification API so Google Chat's notifications
// are routed through the main process → native macOS notifications.

class InterceptedNotification {
  static permission = "granted" as NotificationPermission;
  title: string;
  body: string;
  tag: string;

  constructor(title: string, options?: NotificationOptions) {
    this.title = title;
    this.body = options?.body ?? "";
    this.tag = options?.tag ?? "";

    ipcRenderer.send(IPC_CHANNELS.NOTIFICATION_SHOW, {
      title,
      body: options?.body,
      tag: options?.tag,
    });
  }

  static requestPermission(): Promise<NotificationPermission> {
    return Promise.resolve("granted");
  }

  close(): void {}
  addEventListener(): void {}
  removeEventListener(): void {}
  dispatchEvent(): boolean {
    return true;
  }
}

(window as any).Notification = InterceptedNotification;

// Google Chat updates the document title with "(N)" when there are unreads.
function observeUnreadCount(): void {
  let lastCount = 0;

  const checkTitle = () => {
    const match = document.title.match(/\((\d+)\)/);
    const count = match ? parseInt(match[1], 10) : 0;
    if (count !== lastCount) {
      lastCount = count;
      ipcRenderer.send(IPC_CHANNELS.BADGE_UPDATE, count);
    }
  };

  const titleEl = document.querySelector("title");
  if (titleEl) {
    new MutationObserver(checkTitle).observe(titleEl, {
      childList: true,
      characterData: true,
      subtree: true,
    });
  }

  setInterval(checkTitle, 2000);
  checkTitle();
}

contextBridge.exposeInMainWorld("gchat", {
  platform: process.platform,
});

function injectCSS(): void {
  const css = `
    body { padding-bottom: 8px; }
    [role="main"] { padding-bottom: 12px !important; }
    [data-tooltip="Install Google Chat"] { display: none !important; }
  `;
  const style = document.createElement("style");
  style.textContent = css;
  document.head.appendChild(style);
}

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", () => {
    injectCSS();
    observeUnreadCount();
    showPasskeyWarning();
  });
} else {
  injectCSS();
  observeUnreadCount();
  showPasskeyWarning();
}
