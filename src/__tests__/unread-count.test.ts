import { describe, expect, it } from "vitest";
import { parseHomeUnreadCount } from "../preload/unread-count.js";

describe("parseHomeUnreadCount", () => {
  it("reads the count from the Home shortcut label", () => {
    expect(parseHomeUnreadCount("Home shortcut, 2 unread messages")).toBe(2);
    expect(parseHomeUnreadCount("Home shortcut, 1 unread message")).toBe(1);
    expect(parseHomeUnreadCount("Home shortcut, 128 unread messages")).toBe(128);
  });

  it("is zero when the label has no count", () => {
    expect(parseHomeUnreadCount("Home shortcut")).toBe(0);
    expect(parseHomeUnreadCount("")).toBe(0);
    expect(parseHomeUnreadCount(null)).toBe(0);
    expect(parseHomeUnreadCount(undefined)).toBe(0);
  });
});
