import { app, autoUpdater, dialog, net, shell } from "electron";
import { GITHUB_API_LATEST, GITHUB_RELEASES_URL, SQUIRREL_FEED_URL } from "../constants.js";

declare const __IS_SIGNED__: boolean;

// ── Squirrel Windows startup event handler ─────────────────────────────────
// Must run before app.whenReady(). Returns true if a squirrel event was handled
// (caller should call app.quit() immediately).

export function handleSquirrelStartupEvents(): boolean {
  if (process.platform !== "win32") return false;

  const squirrelEvent = process.argv[1];

  switch (squirrelEvent) {
    case "--squirrel-install":
    case "--squirrel-updated":
      app.quit();
      return true;
    case "--squirrel-uninstall":
      app.quit();
      return true;
    case "--squirrel-obsolete":
      app.quit();
      return true;
  }

  return false;
}

// ── Semver comparison ───────────────────────────────────────────────────────

export function compareSemver(a: string, b: string): number {
  const parse = (v: string) => v.replace(/^v/, "").split(".").map(Number);
  const [aMaj, aMin, aPat] = parse(a);
  const [bMaj, bMin, bPat] = parse(b);
  return aMaj !== bMaj ? aMaj - bMaj : aMin !== bMin ? aMin - bMin : aPat - bPat;
}

// ── GitHub API polling ──────────────────────────────────────────────────────

function fetchLatestRelease(): Promise<{ version: string; releaseUrl: string } | null> {
  return new Promise((resolve) => {
    const request = net.request({
      method: "GET",
      url: GITHUB_API_LATEST,
    });
    request.setHeader("User-Agent", "Gabble-Updater");
    request.setHeader("Accept", "application/vnd.github+json");

    let body = "";
    request.on("response", (response) => {
      response.on("data", (chunk) => { body += chunk; });
      response.on("end", () => {
        try {
          const json = JSON.parse(body);
          resolve({
            version: json.tag_name?.replace(/^v/, "") ?? "",
            releaseUrl: json.html_url ?? GITHUB_RELEASES_URL,
          });
        } catch {
          resolve(null);
        }
      });
    });
    request.on("error", () => resolve(null));
    request.end();
  });
}

// ── macOS: unsigned build — manual download dialog ─────────────────────────

async function checkForUpdatesMacUnsigned(silent: boolean): Promise<void> {
  const latest = await fetchLatestRelease();
  if (!latest || !latest.version) {
    if (!silent) dialog.showMessageBox({ message: "Could not check for updates.", buttons: ["OK"] });
    return;
  }

  if (compareSemver(latest.version, app.getVersion()) > 0) {
    const { response } = await dialog.showMessageBox({
      type: "info",
      title: "Update Available",
      message: `Gabble ${latest.version} is available`,
      detail: `You're on ${app.getVersion()}. Download the new version from GitHub.`,
      buttons: ["Download", "Later"],
      defaultId: 0,
    });
    if (response === 0) shell.openExternal(latest.releaseUrl);
  } else if (!silent) {
    dialog.showMessageBox({
      type: "info",
      title: "No Updates",
      message: "You're on the latest version.",
      buttons: ["OK"],
    });
  }
}

// ── macOS: signed build — Squirrel.Mac via update.electronjs.org ───────────

function checkForUpdatesMacSigned(): void {
  const feedUrl = `https://update.electronjs.org/notuselessdev/gabble/darwin/${app.getVersion()}`;
  autoUpdater.setFeedURL({ url: feedUrl });

  autoUpdater.once("update-downloaded", (_event, _notes, _name, _date, url) => {
    dialog.showMessageBox({
      type: "info",
      title: "Update Ready",
      message: "A new version of Gabble has been downloaded.",
      detail: "Restart to apply the update.",
      buttons: ["Restart", "Later"],
      defaultId: 0,
    }).then(({ response }) => {
      if (response === 0) autoUpdater.quitAndInstall();
    });
  });

  autoUpdater.once("error", () => {
    // Fall back to manual download
    checkForUpdatesMacUnsigned(false);
  });

  autoUpdater.checkForUpdates();
}

// ── Windows: Squirrel.Windows via autoUpdater ──────────────────────────────

function checkForUpdatesWindows(silent: boolean): void {
  autoUpdater.setFeedURL({ url: SQUIRREL_FEED_URL });

  autoUpdater.once("update-downloaded", () => {
    dialog.showMessageBox({
      type: "info",
      title: "Update Ready",
      message: "A new version of Gabble is ready to install.",
      detail: "Restart to apply the update.",
      buttons: ["Restart", "Later"],
      defaultId: 0,
    }).then(({ response }) => {
      if (response === 0) autoUpdater.quitAndInstall();
    });
  });

  autoUpdater.once("update-not-available", () => {
    if (!silent) {
      dialog.showMessageBox({
        type: "info",
        title: "No Updates",
        message: "You're on the latest version.",
        buttons: ["OK"],
      });
    }
  });

  autoUpdater.once("error", () => {
    if (!silent) {
      dialog.showMessageBox({
        type: "warning",
        title: "Update Check Failed",
        message: "Could not check for updates.",
        detail: "Check your internet connection or visit GitHub for the latest release.",
        buttons: ["View on GitHub", "OK"],
      }).then(({ response }) => {
        if (response === 0) shell.openExternal(GITHUB_RELEASES_URL);
      });
    }
  });

  autoUpdater.checkForUpdates();
}

// ── Public API ──────────────────────────────────────────────────────────────

export function checkForUpdates(silent = false): void {
  if (process.platform === "darwin") {
    if (typeof __IS_SIGNED__ !== "undefined" && __IS_SIGNED__) {
      checkForUpdatesMacSigned();
    } else {
      checkForUpdatesMacUnsigned(silent);
    }
  } else if (process.platform === "win32") {
    checkForUpdatesWindows(silent);
  }
}

export function setupAutoUpdater(): void {
  if (!app.isPackaged) return;

  // Check 1 minute after launch (silent)
  setTimeout(() => checkForUpdates(true), 60_000);

  // Check every 4 hours (silent)
  setInterval(() => checkForUpdates(true), 4 * 60 * 60 * 1000);
}
