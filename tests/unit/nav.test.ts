import { describe, expect, it } from "vitest";
import { isActive, NAV_ITEMS } from "@/components/shell/nav";

describe("navigation", () => {
  it("has the eight sections from the brief, in order", () => {
    expect(NAV_ITEMS.map((i) => i.label)).toEqual([
      "Home", "My Plants", "Care Schedule", "Identify", "Dr. Planty", "Discover", "Community", "Profile and Settings",
    ]);
  });
  it("matches nested routes without matching look-alikes", () => {
    expect(isActive("/plants/123", "/plants")).toBe(true);
    expect(isActive("/plantsale", "/plants")).toBe(false);
    expect(isActive("/plants", "/")).toBe(false);
  });
});
