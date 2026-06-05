import { app } from "electron";
import { store } from "../config.js";

export function setupOpenAtLogin(): void {
  const enabled = store.get("openAtLogin");

  try {
    app.setLoginItemSettings({
      openAtLogin: enabled,
      openAsHidden: true,
    });
  } catch {
    // Requires signed app on macOS — silently ignored in dev/unsigned builds
  }

  store.onDidChange("openAtLogin", (newValue) => {
    try {
      app.setLoginItemSettings({
        openAtLogin: newValue ?? false,
        openAsHidden: true,
      });
    } catch {
      // Same — no-op for unsigned builds
    }
  });
}
