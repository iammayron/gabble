import { Notification } from "electron";
import { store } from "./config.js";
import { showMainWindow } from "./window.js";

interface NotificationPayload {
  title: string;
  body?: string;
  tag?: string;
}

// Electron drops a Notification's click handler once the object is garbage
// collected, so hold each one until it is clicked or closed.
const live = new Set<Notification>();

export function requestNotificationPermission(): void {
  if (process.platform !== "darwin") return;
  if (!Notification.isSupported()) return;
  if (store.get("notificationPermissionRequested")) return;
  store.set("notificationPermissionRequested", true);
  new Notification({
    title: "Gabble",
    body: "Notifications are enabled. You'll be alerted for new messages.",
  }).show();
}

// Silent: Chat already plays its own chime in the page, so a native sound would double it.
export function showNotification(payload: NotificationPayload, onClick?: () => void): void {
  if (!Notification.isSupported()) return;
  const notification = new Notification({
    title: payload.title,
    body: payload.body ?? "",
    silent: true,
  });

  live.add(notification);
  notification.on("click", () => {
    live.delete(notification);
    showMainWindow();
    onClick?.();
  });
  notification.on("close", () => live.delete(notification));
  notification.show();
}
