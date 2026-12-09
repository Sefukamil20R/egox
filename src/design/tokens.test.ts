/**
 * Guards the palette: every text/background pairing the components use must
 * meet WCAG 2.2 AA (4.5:1 for body text). Values are read from globals.css,
 * so editing a token there re-runs this check.
 */
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const css = readFileSync(new URL("../app/globals.css", import.meta.url), "utf8");

function token(name: string): string {
  const match = new RegExp(`--color-${name}:\\s*(#[0-9a-fA-F]{6})`).exec(css);
  if (!match?.[1]) throw new Error(`Token --color-${name} not found`);
  return match[1];
}

function luminance(hex: string): number {
  const [r, g, b] = [1, 3, 5].map((i) => {
    const v = parseInt(hex.slice(i, i + 2), 16) / 255;
    return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
  }) as [number, number, number];
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

export function contrastRatio(a: string, b: string): number {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x) as [number, number];
  return (hi + 0.05) / (lo + 0.05);
}

const TEXT_PAIRS: [foreground: string, background: string][] = [
  ["ink", "paper"],
  ["ink-soft", "paper"],
  ["ink-muted", "paper"],
  ["ink-muted", "paper-raised"],
  ["ink-muted", "paper-sunken"],
  ["ink-soft", "paper-sunken"],
  ["moss-700", "paper"],
  ["moss-700", "paper-raised"],
  ["paper-raised", "moss-700"],
  ["paper", "moss-800"],
  ["moss-800", "moss-50"],
  ["ochre-800", "ochre-50"],
  ["clay-700", "clay-50"],
  ["lake-700", "lake-50"],
  ["slate-700", "slate-50"],
  ["paper", "ink"],
  ["mist", "ink"],
  ["ochre-400", "ink"],
  ["moss-100", "ink"],
];

describe("design tokens", () => {
  it.each(TEXT_PAIRS)("%s on %s meets WCAG AA for text (4.5:1)", (fg, bg) => {
    expect(contrastRatio(token(fg), token(bg))).toBeGreaterThanOrEqual(4.5);
  });

  it.each(["paper", "paper-raised", "paper-sunken"])(
    "control borders meet the 3:1 non-text minimum on %s",
    (surface) => {
      expect(contrastRatio(token("control"), token(surface))).toBeGreaterThanOrEqual(3);
    },
  );

  it("the focus ring meets 3:1 against every surface", () => {
    for (const surface of ["paper", "paper-raised", "paper-sunken"]) {
      expect(contrastRatio(token("moss-700"), token(surface))).toBeGreaterThanOrEqual(3);
    }
  });

  // `rule` and `rule-strong` are decorative separators, never the only way a
  // control or state is identified, so they are exempt from 1.4.11.
});
