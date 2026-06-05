import { describe, it, expect } from "vitest";
import { compareSemver } from "../main/features/auto-update.js";

describe("compareSemver", () => {
  it("returns 0 for equal versions", () => {
    expect(compareSemver("1.0.0", "1.0.0")).toBe(0);
    expect(compareSemver("2.3.4", "2.3.4")).toBe(0);
  });

  it("returns positive when a is newer (patch)", () => {
    expect(compareSemver("1.0.1", "1.0.0")).toBeGreaterThan(0);
  });

  it("returns positive when a is newer (minor)", () => {
    expect(compareSemver("1.1.0", "1.0.9")).toBeGreaterThan(0);
  });

  it("returns positive when a is newer (major)", () => {
    expect(compareSemver("2.0.0", "1.9.9")).toBeGreaterThan(0);
  });

  it("returns negative when a is older", () => {
    expect(compareSemver("1.0.0", "1.0.1")).toBeLessThan(0);
    expect(compareSemver("0.9.9", "1.0.0")).toBeLessThan(0);
  });

  it("strips leading v prefix", () => {
    expect(compareSemver("v1.2.0", "1.2.0")).toBe(0);
    expect(compareSemver("v2.0.0", "v1.9.9")).toBeGreaterThan(0);
  });

  it("correctly detects an available update", () => {
    const currentVersion = "1.0.0";
    const latestVersion = "1.1.0";
    expect(compareSemver(latestVersion, currentVersion)).toBeGreaterThan(0);
  });

  it("correctly detects no update needed", () => {
    const currentVersion = "1.1.0";
    const latestVersion = "1.0.0";
    expect(compareSemver(latestVersion, currentVersion)).toBeLessThan(0);
  });
});
