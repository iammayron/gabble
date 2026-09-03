import { Menu, app, shell } from "electron";
import { getMainWindow, showMainWindow } from "../window.js";
import { GOOGLE_CHAT_URL } from "../constants.js";
import { checkForUpdates } from "./auto-update.js";

function sendKey(key: string): void {
  const win = getMainWindow();
  if (!win) return;
  win.webContents.sendInputEvent({ type: "keyDown", keyCode: key } as any);
  win.webContents.sendInputEvent({ type: "keyUp", keyCode: key } as any);
}

export function setupAppMenu(): void {
  const template: Electron.MenuItemConstructorOptions[] = [
    {
      label: app.name,
      submenu: [
        { role: "about" },
        { type: "separator" },
        { role: "hide" },
        { role: "hideOthers" },
        { role: "unhide" },
        { type: "separator" },
        {
          label: "Quit",
          accelerator: "CmdOrCtrl+Q",
          click: () => app.quit(),
        },
      ],
    },
    {
      label: "Edit",
      submenu: [
        { role: "undo" },
        { role: "redo" },
        { type: "separator" },
        { role: "cut" },
        { role: "copy" },
        { role: "paste" },
        { role: "selectAll" },
      ],
    },
    {
      label: "Navigate",
      submenu: [
        {
          label: "Home",
          accelerator: "CmdOrCtrl+Shift+H",
          click: () => getMainWindow()?.loadURL(GOOGLE_CHAT_URL),
        },
        {
          label: "Search",
          accelerator: "CmdOrCtrl+F",
          click: () => sendKey("/"),
        },
        { type: "separator" },
        {
          label: "Back",
          accelerator: "CmdOrCtrl+[",
          click: () => getMainWindow()?.webContents.navigationHistory.goBack(),
        },
        {
          label: "Forward",
          accelerator: "CmdOrCtrl+]",
          click: () => getMainWindow()?.webContents.navigationHistory.goForward(),
        },
        { type: "separator" },
        {
          label: "Reload",
          accelerator: "CmdOrCtrl+R",
          click: () => getMainWindow()?.webContents.reload(),
        },
        {
          label: "Force Reload",
          accelerator: "CmdOrCtrl+Shift+R",
          click: () => getMainWindow()?.webContents.reloadIgnoringCache(),
        },
        { type: "separator" },
        {
          label: "New Direct Message",
          accelerator: "CmdOrCtrl+Shift+N",
          click: () => sendKey("d"),
        },
        {
          label: "Previous Conversation",
          accelerator: "CmdOrCtrl+Shift+[",
          click: () => sendKey("k"),
        },
        {
          label: "Next Conversation",
          accelerator: "CmdOrCtrl+Shift+]",
          click: () => sendKey("j"),
        },
      ],
    },
    {
      label: "Window",
      submenu: [
        {
          label: "Show Gabble",
          accelerator: "CmdOrCtrl+Shift+G",
          click: () => showMainWindow(),
        },
        {
          label: "Hide",
          accelerator: "CmdOrCtrl+W",
          click: () => getMainWindow()?.hide(),
        },
        { type: "separator" },
        { role: "minimize" },
        { role: "zoom" },
        { type: "separator" },
        { role: "front" },
      ],
    },
    {
      label: "Help",
      submenu: [
        {
          label: `Version ${app.getVersion()}`,
          enabled: false,
        },
        {
          label: "Check for Updates…",
          click: () => checkForUpdates(false),
        },
        { type: "separator" },
        {
          label: "View on GitHub",
          click: () => shell.openExternal("https://github.com/iammayron/gabble"),
        },
        {
          label: "Report a Bug",
          click: () => shell.openExternal("https://github.com/iammayron/gabble/issues"),
        },
        { type: "separator" },
        {
          label: "Not Useless",
          click: () => shell.openExternal("https://notuseless.dev"),
        },
        {
          label: "Made by Mayron Alves",
          click: () => shell.openExternal("https://mayronalves.com"),
        },
        {
          label: "🍕 Buy me a Pizza",
          click: () => shell.openExternal("https://www.buymeacoffee.com/iammayron"),
        },
      ],
    },
  ];

  const menu = Menu.buildFromTemplate(template);
  Menu.setApplicationMenu(menu);
}
