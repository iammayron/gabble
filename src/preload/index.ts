import { contextBridge, ipcRenderer } from "electron";
import { IPC_CHANNELS } from "../main/constants.js";
import { installMainWorldOverrides, type GabbleBridge } from "./main-world.js";
import { showPasskeyWarning } from "./passkey-warning.js";
import { HOME_SHORTCUT_SELECTOR, parseHomeUnreadCount } from "./unread-count.js";

const BRIDGE_KEY = "gchat";

// Click callbacks for notifications still on screen, keyed by the id the main
// process echoes back on click. Capped so dismissed ones don't pile up.
const MAX_PENDING_CLICKS = 50;
const pendingClicks = new Map<number, () => void>();
let nextNotificationId = 0;

ipcRenderer.on(IPC_CHANNELS.NOTIFICATION_CLICK, (_event, id: number) => {
  const onClick = pendingClicks.get(id);
  pendingClicks.delete(id);
  onClick?.();
});

// Last badge value sent from this page. Null until the first send: the Dock keeps
// its badge across page loads, so a fresh page cannot assume it starts cleared.
let lastBadge: number | null = null;

function sendBadge(count: number): void {
  if (count === lastBadge) return;
  lastBadge = count;
  ipcRenderer.send(IPC_CHANNELS.BADGE_UPDATE, count);
}

const bridge: GabbleBridge & { platform: NodeJS.Platform } = {
  platform: process.platform,
  notify(payload, onClick) {
    const id = ++nextNotificationId;
    pendingClicks.set(id, onClick);
    if (pendingClicks.size > MAX_PENDING_CLICKS) {
      pendingClicks.delete(pendingClicks.keys().next().value!);
    }
    ipcRenderer.send(IPC_CHANNELS.NOTIFICATION_SHOW, { ...payload, id });
  },
  setBadge: sendBadge,
};

contextBridge.exposeInMainWorld(BRIDGE_KEY, bridge);
contextBridge.executeInMainWorld({ func: installMainWorldOverrides, args: [BRIDGE_KEY] });

// Dock badge: Chat's own unread total, read off the sidebar Home shortcut.
// Pages without the shortcut (sign-in, still loading) leave the badge alone.
function observeUnreadCount(): void {
  const check = () => {
    const label = document.querySelector(HOME_SHORTCUT_SELECTOR)?.getAttribute("aria-label");
    const count = parseHomeUnreadCount(label);
    if (count !== null) sendBadge(count);
  };

  setInterval(check, 2000);
  check();
}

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
