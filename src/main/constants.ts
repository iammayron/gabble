export const GOOGLE_CHAT_URL = "https://chat.google.com";

export const USER_AGENT =
  "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36";

export const APP_NAME = "Gabble";

export const GITHUB_REPO = "notuselessdev/gabble";
export const GITHUB_RELEASES_URL = `https://github.com/${GITHUB_REPO}/releases`;
export const GITHUB_API_LATEST = `https://api.github.com/repos/${GITHUB_REPO}/releases/latest`;
export const SQUIRREL_FEED_URL = `https://github.com/${GITHUB_REPO}/releases/latest/download`;

export const IPC_CHANNELS = {
  NOTIFICATION_SHOW: "notification:show",
  NOTIFICATION_CLICK: "notification:click",
  BADGE_UPDATE: "badge:update",
} as const;
