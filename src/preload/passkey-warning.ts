import { isGoogleSignInPage } from "../main/url-routing.js";

// Passkeys can't work for Google sign-in inside Gabble: macOS only lets a
// non-browser app use iCloud Keychain / 1Password passkeys for domains whose
// apple-app-site-association lists the app, and google.com lists none.
// Warn on Google's sign-in pages so the user picks the password path instead.

const BANNER_ID = "gabble-passkey-warning";

// Built with DOM APIs and CSSOM styles only: accounts.google.com enforces
// Trusted Types and a strict CSP, which block innerHTML and injected <style>.
function buildBanner(): HTMLElement {
  const banner = document.createElement("div");
  banner.id = BANNER_ID;
  banner.setAttribute("role", "status");
  Object.assign(banner.style, {
    position: "fixed",
    top: "12px",
    left: "50%",
    transform: "translateX(-50%)",
    zIndex: "2147483647",
    maxWidth: "min(640px, calc(100vw - 24px))",
    display: "flex",
    alignItems: "flex-start",
    gap: "12px",
    padding: "10px 12px 10px 16px",
    borderRadius: "8px",
    background: "#fef7e0",
    color: "#3c2a00",
    border: "1px solid #f9d77e",
    boxShadow: "0 2px 8px rgba(0, 0, 0, 0.15)",
    font: "14px/1.45 -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif",
  });

  const text = document.createElement("div");
  const title = document.createElement("strong");
  title.textContent = "Passkeys don't work in Gabble. ";
  text.append(
    title,
    "If Google asks for a passkey, choose “Try another way” → “Enter your password”.",
  );

  const close = document.createElement("button");
  close.type = "button";
  close.textContent = "×";
  close.setAttribute("aria-label", "Dismiss");
  Object.assign(close.style, {
    flex: "none",
    border: "none",
    background: "transparent",
    color: "inherit",
    font: "20px/1 sans-serif",
    cursor: "pointer",
    padding: "0 4px",
  });

  banner.append(text, close);
  close.addEventListener("click", () => banner.remove());
  return banner;
}

export function showPasskeyWarning(): void {
  if (!isGoogleSignInPage(window.location.href)) return;
  if (document.getElementById(BANNER_ID)) return;
  document.body.appendChild(buildBanner());
}
