import Store from "electron-store";

export interface AppConfig {
  spellCheck: boolean;
  notificationPermissionRequested: boolean;
  openAtLogin: boolean;
  windowBounds: {
    x?: number;
    y?: number;
    width: number;
    height: number;
    isMaximized: boolean;
  };
}

const defaults: AppConfig = {
  spellCheck: true,
  notificationPermissionRequested: false,
  openAtLogin: false,
  windowBounds: {
    width: 1200,
    height: 800,
    isMaximized: false,
  },
};

export const store = new Store<AppConfig>({
  name: "config",
  defaults,
});
