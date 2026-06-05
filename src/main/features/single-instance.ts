import { app } from "electron";
import { showMainWindow } from "../window.js";

export function enforceSingleInstance(): boolean {
  const gotLock = app.requestSingleInstanceLock();
  if (gotLock) {
    app.on("second-instance", () => showMainWindow());
  }
  return gotLock;
}
