import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const css = readFileSync("src/app/globals.css", "utf8");
const token = (name: string) => css.match(new RegExp(`--color-${name}: (#[0-9a-f]{6});`))![1];

const luminance = (hex: string) => {
  const [r, g, b] = [1, 3, 5].map((i) => {
    const c = parseInt(hex.slice(i, i + 2), 16) / 255;
    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
const ratio = (a: string, b: string) => {
  const [hi, lo] = [luminance(token(a)), luminance(token(b))].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
};

describe("text colours meet WCAG AA (4.5:1)", () => {
  const pairs = ["ink", "muted", "leaf", "water", "sun", "danger"].flatMap((fg) => [[fg, "paper"], [fg, "surface"]]);
  pairs.push(["surface", "leaf"], ["surface", "leaf-dark"], ["ink", "sprout"]);
  it.each(pairs)("%s on %s", (fg, bg) => expect(ratio(fg, bg)).toBeGreaterThanOrEqual(4.5));
});
