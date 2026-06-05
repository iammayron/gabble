import { describe, it, expect } from "vitest";
import {
  isGoogleUrl,
  isGoogleWidget,
  shouldRedirectToChat,
  GOOGLE_AUTH_DOMAINS,
  GOOGLE_WIDGET_DOMAINS,
} from "../main/url-routing.js";

describe("isGoogleUrl", () => {
  it("allows Google Chat", () => {
    expect(isGoogleUrl("https://chat.google.com")).toBe(true);
    expect(isGoogleUrl("https://chat.google.com/room/abc123")).toBe(true);
  });

  it("allows Google accounts (auth flow)", () => {
    expect(isGoogleUrl("https://accounts.google.com/signin")).toBe(true);
    expect(isGoogleUrl("https://myaccount.google.com/security")).toBe(true);
  });

  it("allows Google Workspace SSO", () => {
    expect(isGoogleUrl("https://www.google.com/a/mycompany.com")).toBe(true);
  });

  it("allows gstatic (CSS/JS served by Google)", () => {
    expect(isGoogleUrl("https://ssl.gstatic.com/chat/something.js")).toBe(true);
  });

  it("blocks external sites", () => {
    expect(isGoogleUrl("https://github.com")).toBe(false);
    expect(isGoogleUrl("https://meet.google.com/xyz")).toBe(false);
    expect(isGoogleUrl("https://evil.com?q=https://chat.google.com")).toBe(false);
  });

  it("blocks widget domains", () => {
    for (const domain of GOOGLE_WIDGET_DOMAINS) {
      expect(isGoogleUrl(domain)).toBe(false);
    }
  });

  it("every auth domain matches itself", () => {
    for (const domain of GOOGLE_AUTH_DOMAINS) {
      expect(isGoogleUrl(domain)).toBe(true);
    }
  });
});

describe("isGoogleWidget", () => {
  it("matches contacts.google.com", () => {
    expect(isGoogleWidget("https://contacts.google.com/widget")).toBe(true);
  });

  it("matches ogs.google.com", () => {
    expect(isGoogleWidget("https://ogs.google.com/u/0/widget")).toBe(true);
  });

  it("matches people-pa.googleapis.com", () => {
    expect(isGoogleWidget("https://people-pa.googleapis.com/v2/people")).toBe(true);
  });

  it("does not match auth domains", () => {
    expect(isGoogleWidget("https://chat.google.com")).toBe(false);
    expect(isGoogleWidget("https://accounts.google.com")).toBe(false);
  });

  it("does not match arbitrary URLs", () => {
    expect(isGoogleWidget("https://google.com")).toBe(false);
    expect(isGoogleWidget("https://example.com")).toBe(false);
  });

  it("every widget domain matches itself", () => {
    for (const domain of GOOGLE_WIDGET_DOMAINS) {
      expect(isGoogleWidget(domain)).toBe(true);
    }
  });
});

describe("shouldRedirectToChat", () => {
  it("redirects after OAuth sign-in", () => {
    expect(shouldRedirectToChat("https://accounts.google.com/signin/oauth/consent")).toBe(true);
  });

  it("redirects after myaccount navigation", () => {
    expect(shouldRedirectToChat("https://myaccount.google.com/u/0/")).toBe(true);
  });

  it("redirects for accounts.google.com root", () => {
    expect(shouldRedirectToChat("https://accounts.google.com/")).toBe(true);
  });

  it("does not redirect for normal chat URLs", () => {
    expect(shouldRedirectToChat("https://chat.google.com/room/abc")).toBe(false);
  });

  it("does not redirect for accounts sub-pages", () => {
    expect(shouldRedirectToChat("https://accounts.google.com/ServiceLogin")).toBe(false);
  });
});
