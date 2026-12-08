import { describe, it, expect } from "vitest";
import {
  isGoogleUrl,
  isGoogleWidget,
  isGoogleEmbedUrl,
  isMeetUrl,
  isPlaceholderWindowUrl,
  canOpenExternal,
  unwrapGoogleRedirect,
  shouldRedirectToChat,
  isGoogleSignInPage,
  shouldRecoverToChat,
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

  it("does not treat Drive as a main-window URL", () => {
    expect(isGoogleUrl("https://drive.google.com/file/d/abc")).toBe(false);
    expect(isGoogleUrl("https://drive.google.com/auth_warmup")).toBe(false);
    expect(isGoogleUrl("https://docs.google.com/file/d/abc/preview")).toBe(false);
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

describe("isGoogleEmbedUrl", () => {
  it("allows Drive preview iframes", () => {
    expect(isGoogleEmbedUrl("https://drive.google.com/auth_warmup")).toBe(true);
    expect(isGoogleEmbedUrl("https://drive.google.com/file/d/abc/preview")).toBe(true);
  });

  it("allows Docs and Workspace studio embeds", () => {
    expect(isGoogleEmbedUrl("https://docs.google.com/file/d/abc/preview")).toBe(true);
    expect(isGoogleEmbedUrl("https://studio.workspace.google.com/u/0/sidepanel/workflows")).toBe(
      true
    );
  });

  it("allows usercontent, gstatic, and ggpht", () => {
    expect(isGoogleEmbedUrl("https://lh3.googleusercontent.com/a-/photo")).toBe(true);
    expect(isGoogleEmbedUrl("https://ssl.gstatic.com/docs/icon.png")).toBe(true);
    expect(isGoogleEmbedUrl("https://lh3.ggpht.com/photo")).toBe(true);
  });

  it("allows widget and auth hosts Chat already embeds", () => {
    expect(isGoogleEmbedUrl("https://contacts.google.com/widget")).toBe(true);
    expect(isGoogleEmbedUrl("https://ogs.google.com/u/0/widget")).toBe(true);
    expect(isGoogleEmbedUrl("https://people-pa.googleapis.com/v2/people")).toBe(true);
    expect(isGoogleEmbedUrl("https://chat.google.com")).toBe(true);
    expect(isGoogleEmbedUrl("https://accounts.google.com/RotateCookiesPage")).toBe(true);
    expect(isGoogleEmbedUrl("https://accounts.youtube.com/signin")).toBe(true);
  });

  it("rejects http embeds even on Google hosts", () => {
    expect(isGoogleEmbedUrl("http://drive.google.com/auth_warmup")).toBe(false);
  });

  it("allows about/blob/data frame URLs", () => {
    expect(isGoogleEmbedUrl("about:blank")).toBe(true);
    expect(isGoogleEmbedUrl("about:srcdoc")).toBe(true);
    expect(isGoogleEmbedUrl("blob:https://chat.google.com/abc-123")).toBe(true);
    expect(isGoogleEmbedUrl("data:image/png;base64,abc")).toBe(true);
  });

  it("blocks non-Google sites", () => {
    expect(isGoogleEmbedUrl("https://github.com")).toBe(false);
    expect(isGoogleEmbedUrl("https://evil.com?q=https://drive.google.com")).toBe(false);
    expect(isGoogleEmbedUrl("https://notgoogle.com")).toBe(false);
    expect(isGoogleEmbedUrl("https://google.com.evil.com")).toBe(false);
  });

  it("allows the Chat Meet mini player iframe", () => {
    expect(isGoogleEmbedUrl("https://meet.google.com/call?origin=https://chat.google.com")).toBe(
      true
    );
    expect(isGoogleEmbedUrl("https://meet.google.com/_/frame")).toBe(true);
    expect(isGoogleEmbedUrl("https://meet.google.com/abc-defg-hij")).toBe(true);
  });
});

describe("isMeetUrl", () => {
  it("matches Meet meeting URLs", () => {
    expect(isMeetUrl("https://meet.google.com/abc-defg-hij")).toBe(true);
    expect(isMeetUrl("https://meet.google.com/lookup/xyz?authuser=0")).toBe(true);
    expect(isMeetUrl("https://meet.google.com/new")).toBe(true);
    expect(isMeetUrl("https://meet.google.com")).toBe(true);
  });

  it("matches Meet subdomains", () => {
    expect(isMeetUrl("https://stream.meet.google.com/abc")).toBe(true);
  });

  it("matches Google URL redirectors that point at Meet", () => {
    expect(isMeetUrl("https://www.google.com/url?q=https://meet.google.com/abc-defg-hij")).toBe(
      true
    );
    expect(
      isMeetUrl("https://google.com/url?url=https://meet.google.com/abc-defg-hij")
    ).toBe(true);
  });

  it("does not match Chat, Drive, or unrelated sites", () => {
    expect(isMeetUrl("https://chat.google.com")).toBe(false);
    expect(isMeetUrl("https://drive.google.com/file/d/abc")).toBe(false);
    expect(isMeetUrl("https://meet.google.com.evil.com/abc")).toBe(false);
    expect(isMeetUrl("https://www.google.com/url?q=https://github.com")).toBe(false);
    expect(isMeetUrl("http://meet.google.com/abc-defg-hij")).toBe(false);
  });
});

describe("isPlaceholderWindowUrl", () => {
  it("matches blank window.open placeholders", () => {
    expect(isPlaceholderWindowUrl("")).toBe(true);
    expect(isPlaceholderWindowUrl("about:blank")).toBe(true);
    expect(isPlaceholderWindowUrl("about:blank#blocked")).toBe(true);
    expect(isPlaceholderWindowUrl("about:blank?foo=1")).toBe(true);
  });

  it("does not match real destinations", () => {
    expect(isPlaceholderWindowUrl("https://meet.google.com/abc")).toBe(false);
    expect(isPlaceholderWindowUrl("https://chat.google.com")).toBe(false);
    expect(isPlaceholderWindowUrl("about:srcdoc")).toBe(false);
  });
});

describe("unwrapGoogleRedirect", () => {
  it("unwraps google.com/url destinations", () => {
    expect(
      unwrapGoogleRedirect("https://www.google.com/url?q=https://meet.google.com/abc-defg-hij")
    ).toBe("https://meet.google.com/abc-defg-hij");
  });

  it("leaves non-redirect URLs unchanged", () => {
    expect(unwrapGoogleRedirect("https://meet.google.com/abc-defg-hij")).toBe(
      "https://meet.google.com/abc-defg-hij"
    );
    expect(unwrapGoogleRedirect("https://chat.google.com/room/abc")).toBe(
      "https://chat.google.com/room/abc"
    );
  });
});

describe("canOpenExternal", () => {
  it("allows http(s) URLs", () => {
    expect(canOpenExternal("https://meet.google.com/abc")).toBe(true);
    expect(canOpenExternal("http://example.com")).toBe(true);
  });

  it("rejects blank, javascript, and data URLs", () => {
    expect(canOpenExternal("about:blank")).toBe(false);
    expect(canOpenExternal("javascript:alert(1)")).toBe(false);
    expect(canOpenExternal("data:text/html,hi")).toBe(false);
    expect(canOpenExternal("not a url")).toBe(false);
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

describe("isGoogleSignInPage", () => {
  it("matches Google sign-in and challenge pages", () => {
    expect(isGoogleSignInPage("https://accounts.google.com/v3/signin/identifier")).toBe(true);
    expect(isGoogleSignInPage("https://accounts.google.com/v3/signin/challenge/pk")).toBe(true);
    expect(isGoogleSignInPage("https://accounts.google.com/")).toBe(true);
  });

  it("ignores Chat and other Google hosts", () => {
    expect(isGoogleSignInPage("https://chat.google.com")).toBe(false);
    expect(isGoogleSignInPage("https://myaccount.google.com/security")).toBe(false);
  });

  it("ignores look-alike hosts and non-https", () => {
    expect(isGoogleSignInPage("https://accounts.google.com.evil.com/")).toBe(false);
    expect(isGoogleSignInPage("http://accounts.google.com/")).toBe(false);
    expect(isGoogleSignInPage("not a url")).toBe(false);
  });
});

describe("shouldRecoverToChat", () => {
  it("leaves Chat alone", () => {
    expect(shouldRecoverToChat("https://chat.google.com/room/abc")).toBe(false);
  });

  it("leaves Google sign-in pages alone", () => {
    expect(shouldRecoverToChat("https://accounts.google.com/v3/signin/challenge/selection")).toBe(false);
    expect(shouldRecoverToChat("https://accounts.google.com/v3/signin/challenge/pk")).toBe(false);
    expect(shouldRecoverToChat("https://www.google.com/a/example.com/acs")).toBe(false);
  });

  it("recovers from error and blank pages", () => {
    expect(shouldRecoverToChat("chrome-error://chromewebdata/")).toBe(true);
    expect(shouldRecoverToChat("about:blank")).toBe(true);
    expect(shouldRecoverToChat("")).toBe(true);
  });
});
