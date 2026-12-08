// URLs that should navigate the main window (auth flows)
export const GOOGLE_AUTH_DOMAINS = [
  "https://chat.google.com",
  "https://accounts.google.com",
  "https://myaccount.google.com",
  "https://accounts.youtube.com",
  "https://ssl.gstatic.com",
  "https://www.google.com/recaptcha",
  "https://www.google.com/a/",
];

// Google internal widget/popup URLs — deny silently, don't open anywhere
export const GOOGLE_WIDGET_DOMAINS = [
  "https://contacts.google.com",
  "https://ogs.google.com",
  "https://people-pa.googleapis.com",
];

export const isGoogleUrl = (url: string): boolean =>
  GOOGLE_AUTH_DOMAINS.some((domain) => url.startsWith(domain));

export const isGoogleWidget = (url: string): boolean =>
  GOOGLE_WIDGET_DOMAINS.some((domain) => url.startsWith(domain));

const meetHost = (hostname: string): boolean =>
  hostname === "meet.google.com" || hostname.endsWith(".meet.google.com");

export const unwrapGoogleRedirect = (url: string): string => {
  try {
    const parsed = new URL(url);
    const isGoogleRedirect =
      (parsed.hostname === "www.google.com" || parsed.hostname === "google.com") &&
      parsed.pathname === "/url";
    if (!isGoogleRedirect) return url;
    return parsed.searchParams.get("q") || parsed.searchParams.get("url") || url;
  } catch {
    return url;
  }
};

// Meet Join in Chat is an in-page iframe (meet.google.com/call, name=pip_frame).
// The main window must stay on Chat; Meet windows/iframes stay in-app.
export const isMeetUrl = (url: string): boolean => {
  try {
    const { hostname, protocol } = new URL(unwrapGoogleRedirect(url));
    return protocol === "https:" && meetHost(hostname);
  } catch {
    return false;
  }
};

// window.open() with no URL, or with a blank placeholder Chat fills in later.
export const isPlaceholderWindowUrl = (url: string): boolean =>
  !url || url === "about:blank" || url.startsWith("about:blank");

export const canOpenExternal = (url: string): boolean => {
  try {
    const { protocol } = new URL(url);
    return protocol === "http:" || protocol === "https:";
  } catch {
    return false;
  }
};

// Hosts Chat embeds in iframes (Drive image previews, widgets, usercontent).
// Wider than isGoogleUrl so Drive/Docs stay in-frame and do not navigate the main window.
const GOOGLE_EMBED_HOSTS = [
  "google.com",
  "googleusercontent.com",
  "gstatic.com",
  "googleapis.com",
  "ggpht.com",
] as const;

const isGoogleOwnedHost = (hostname: string): boolean =>
  GOOGLE_EMBED_HOSTS.some((host) => hostname === host || hostname.endsWith(`.${host}`));

export const isGoogleEmbedUrl = (url: string): boolean => {
  if (isGoogleUrl(url) || isGoogleWidget(url)) return true;
  if (url.startsWith("about:") || url.startsWith("blob:") || url.startsWith("data:")) {
    return true;
  }
  try {
    const { hostname, protocol } = new URL(url);
    if (protocol !== "https:") return false;
    return isGoogleOwnedHost(hostname);
  } catch {
    return false;
  }
};

// URLs that should bounce back to chat after completing (sign-in flows)
export const shouldRedirectToChat = (url: string): boolean =>
  url.startsWith("https://accounts.google.com/signin/oauth") ||
  url.startsWith("https://myaccount.google.com") ||
  url === "https://accounts.google.com/";

// Google sign-in pages, where Gabble warns that passkeys can't work in-app.
export const isGoogleSignInPage = (url: string): boolean => {
  try {
    const { hostname, protocol } = new URL(url);
    return protocol === "https:" && hostname === "accounts.google.com";
  } catch {
    return false;
  }
};

// Online check: reload Chat only when the window is stranded off Google (error
// page, blank). Never while on Chat or a sign-in page, or it interrupts sign-in.
export const shouldRecoverToChat = (url: string): boolean => !isGoogleUrl(url);
