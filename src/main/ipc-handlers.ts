import { ipcMain, app } from "electron";
import { IPC_CHANNELS } from "./constants.js";
import { showNotification } from "./notifications.js";

export function registerIpcHandlers(): void {
  ipcMain.on(IPC_CHANNELS.NOTIFICATION_SHOW, (_event, payload) => {
    showNotification(payload);
  });

  ipcMain.on(IPC_CHANNELS.BADGE_UPDATE, (_event, count: number) => {
    if (process.platform === "darwin") {
      app.dock?.setBadge(count > 0 ? String(count) : "");
    }
  });
}
