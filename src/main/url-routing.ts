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

// URLs that should bounce back to chat after completing (sign-in flows)
export const shouldRedirectToChat = (url: string): boolean =>
  url.startsWith("https://accounts.google.com/signin/oauth") ||
  url.startsWith("https://myaccount.google.com") ||
  url === "https://accounts.google.com/";
