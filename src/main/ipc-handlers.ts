import { ipcMain, app } from "electron";
import { IPC_CHANNELS } from "./constants.js";
import { showNotification } from "./notifications.js";

export function registerIpcHandlers(): void {
  ipcMain.on(IPC_CHANNELS.NOTIFICATION_SHOW, (event, payload) => {
    const { sender } = event;
    showNotification(payload, () => {
      if (!sender.isDestroyed()) sender.send(IPC_CHANNELS.NOTIFICATION_CLICK, payload.id);
    });
  });

  // count > 0: number; -1: dot (Badging API with no count); 0: clear.
  ipcMain.on(IPC_CHANNELS.BADGE_UPDATE, (_event, count: number) => {
    if (process.platform === "darwin") {
      app.dock?.setBadge(count > 0 ? String(count) : count < 0 ? "•" : "");
    }
  });
}
