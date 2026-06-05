import { Notification } from "electron";
import { store } from "./config.js";
import { showMainWindow } from "./window.js";

interface NotificationPayload {
  title: string;
  body?: string;
  tag?: string;
}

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

export function showNotification(payload: NotificationPayload): void {
  const notification = new Notification({
    title: payload.title,
    body: payload.body ?? "",
    silent: false,
  });

  notification.on("click", () => showMainWindow());
  notification.show();
}
