// Runs in the page's main world via contextBridge.executeInMainWorld, so it is
// serialized with Function.toString(): it must not reference anything outside
// its own body (no imports, no bundler helpers). Class fields stay `declare`:
// Vite compiles real ones to a __publicField helper the page does not have.
//
// With contextIsolation on, assigning window.Notification in the preload only
// changes the preload's isolated world; Chat never sees it. These overrides have
// to live in the main world, and call back out through the bridge.

export interface GabbleBridge {
  notify(payload: { title: string; body: string; tag: string }, onClick: () => void): void;
  setBadge(count: number): void;
}

export function installMainWorldOverrides(bridgeKey: string): void {
  const bridge = (window as unknown as Record<string, GabbleBridge>)[bridgeKey];
  if (!bridge) return;

  const toPayload = (title: unknown, options?: NotificationOptions) => ({
    title: String(title ?? ""),
    body: String(options?.body ?? ""),
    tag: String(options?.tag ?? ""),
  });

  class GabbleNotification extends EventTarget {
    declare title: string;
    declare body: string;
    declare tag: string;
    declare data: unknown;
    declare onclick: ((this: GabbleNotification, ev: Event) => unknown) | null;
    declare onshow: ((this: GabbleNotification, ev: Event) => unknown) | null;
    declare onclose: ((this: GabbleNotification, ev: Event) => unknown) | null;
    declare onerror: ((this: GabbleNotification, ev: Event) => unknown) | null;

    static get permission(): NotificationPermission {
      return "granted";
    }

    static get maxActions(): number {
      return 0;
    }

    static requestPermission(
      callback?: (permission: NotificationPermission) => void
    ): Promise<NotificationPermission> {
      callback?.("granted");
      return Promise.resolve("granted");
    }

    constructor(title: string, options?: NotificationOptions) {
      super();
      const payload = toPayload(title, options);
      this.title = payload.title;
      this.body = payload.body;
      this.tag = payload.tag;
      this.data = options?.data ?? null;
      this.onclick = null;
      this.onshow = null;
      this.onclose = null;
      this.onerror = null;

      bridge.notify(payload, () => {
        window.focus();
        this.fire("click");
      });
      setTimeout(() => this.fire("show"), 0);
    }

    close(): void {
      this.fire("close");
    }

    private fire(type: "click" | "show" | "close"): void {
      const event = new Event(type, { cancelable: true });
      const handler = this[`on${type}`];
      if (typeof handler === "function") handler.call(this, event);
      this.dispatchEvent(event);
    }
  }

  Object.defineProperty(window, "Notification", {
    value: GabbleNotification,
    writable: true,
    configurable: true,
  });

  // Electron does not display service-worker notifications, and Chat sends its
  // message alerts that way. Route the page's calls to the native path instead.
  if (typeof ServiceWorkerRegistration !== "undefined") {
    ServiceWorkerRegistration.prototype.showNotification = function (
      title: string,
      options?: NotificationOptions
    ): Promise<void> {
      bridge.notify(toPayload(title, options), () => window.focus());
      return Promise.resolve();
    };
    ServiceWorkerRegistration.prototype.getNotifications = function (): Promise<Notification[]> {
      return Promise.resolve([]);
    };
  }

  // Badging API: Chat sets the unread count here when it thinks it is installed.
  // A call with no count means "show a dot"; the bridge takes -1 for that.
  const nav = navigator as Navigator & {
    setAppBadge?: (contents?: number) => Promise<void>;
    clearAppBadge?: () => Promise<void>;
  };
  nav.setAppBadge = (contents?: number) => {
    bridge.setBadge(contents === undefined ? -1 : Math.max(0, Math.floor(Number(contents)) || 0));
    return Promise.resolve();
  };
  nav.clearAppBadge = () => {
    bridge.setBadge(0);
    return Promise.resolve();
  };
}
