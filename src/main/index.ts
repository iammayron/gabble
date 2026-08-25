import { app } from "electron";
import { enforceSingleInstance } from "./features/single-instance.js";
import { setupOpenAtLogin } from "./features/open-at-login.js";
import { startOnlineCheck, stopOnlineCheck } from "./features/online-check.js";
import { setupAppMenu } from "./features/app-menu.js";
import { registerIpcHandlers } from "./ipc-handlers.js";
import { createMainWindow, getMainWindow } from "./window.js";
import { requestNotificationPermission } from "./notifications.js";
import { handleSquirrelStartupEvents, setupAutoUpdater } from "./features/auto-update.js";
import { setupMediaPermissions } from "./features/media-permissions.js";

if (process.platform === "win32") {
  app.setAppUserModelId("com.mayron.gabble");
  if (handleSquirrelStartupEvents()) process.exit(0);
}

if (!enforceSingleInstance()) {
  app.quit();
}

app.whenReady().then(() => {
  registerIpcHandlers();
  setupMediaPermissions();
  createMainWindow();
  setupAppMenu();
  setupOpenAtLogin();
  startOnlineCheck();
  setupAutoUpdater();

  setTimeout(requestNotificationPermission, 3000);

  app.on("activate", () => {
    const win = getMainWindow();
    if (win) {
      win.show();
    } else {
      createMainWindow();
    }
  });
});

app.on("window-all-closed", () => {
  if (process.platform !== "darwin") {
    app.quit();
  }
});

app.on("before-quit", () => {
  stopOnlineCheck();
});
