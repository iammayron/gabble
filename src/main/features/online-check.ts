import { net } from "electron";
import { getMainWindow } from "../window.js";
import { GOOGLE_CHAT_URL } from "../constants.js";
import { shouldRecoverToChat } from "../url-routing.js";

let checkInterval: ReturnType<typeof setInterval> | null = null;

export function startOnlineCheck(): void {
  if (checkInterval) return;

  checkInterval = setInterval(async () => {
    const online = await checkConnectivity();
    if (online) {
      const win = getMainWindow();
      if (win && !win.isDestroyed()) {
        if (shouldRecoverToChat(win.webContents.getURL())) {
          win.loadURL(GOOGLE_CHAT_URL);
        }
      }
    }
  }, 30_000);
}

async function checkConnectivity(): Promise<boolean> {
  return new Promise((resolve) => {
    const request = net.request({ method: "HEAD", url: "https://chat.google.com" });
    request.on("response", () => resolve(true));
    request.on("error", () => resolve(false));
    request.end();
  });
}

export function stopOnlineCheck(): void {
  if (checkInterval) {
    clearInterval(checkInterval);
    checkInterval = null;
  }
}
