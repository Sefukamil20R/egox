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
  // Light product surfaces
  ["ink", "white"],
  ["ink-soft", "white"],
  ["ink-muted", "white"],
  ["ink-soft", "cloud"],
  ["ink-muted", "cloud"],
  ["ink-muted", "cloud-strong"],
  ["lime-ink", "white"],
  ["lime-ink", "lime-soft"],
  ["canopy-600", "white"],
  ["white", "canopy-900"],
  ["canopy-950", "lime"],
  // Status badges (soft fill + strong text)
  ["status-planned", "status-planned-soft"],
  ["status-active", "status-active-soft"],
  ["status-done", "status-done-soft"],
  ["status-paused", "status-paused-soft"],
  ["status-lost", "status-lost-soft"],
  ["status-attention", "status-attention-soft"],
  // Dark canopy surfaces
  ["white", "canopy-950"],
  ["mint", "canopy-950"],
  ["mint", "canopy-900"],
  ["mint", "canopy-800"],
  ["mint-muted", "canopy-950"],
  ["mint-muted", "canopy-900"],
  ["lime", "canopy-950"],
  ["lime", "canopy-900"],
];

describe("design tokens", () => {
  it.each(TEXT_PAIRS)("%s on %s meets WCAG AA for text (4.5:1)", (fg, bg) => {
    expect(contrastRatio(token(fg), token(bg))).toBeGreaterThanOrEqual(4.5);
  });

  it.each(["white", "cloud"])("control borders meet the 3:1 non-text minimum on %s", (surface) => {
    expect(contrastRatio(token("control"), token(surface))).toBeGreaterThanOrEqual(3);
  });

  it("status markers on dark maps meet 3:1 against the canopy", () => {
    for (const status of ["planned", "active", "done", "paused", "attention", "lost"]) {
      expect(
        contrastRatio(token(`status-${status}-bright`), token("canopy-950")),
      ).toBeGreaterThanOrEqual(3);
    }
  });

  it("status markers on light maps meet 3:1 against white", () => {
    for (const status of ["planned", "active", "done", "paused", "attention", "lost"]) {
      expect(contrastRatio(token(`status-${status}`), token("white"))).toBeGreaterThanOrEqual(3);
    }
  });

  it("the focus ring meets 3:1 on light surfaces, and lime on dark", () => {
    for (const surface of ["white", "cloud"]) {
      expect(contrastRatio(token("canopy-600"), token(surface))).toBeGreaterThanOrEqual(3);
    }
    expect(contrastRatio(token("lime"), token("canopy-950"))).toBeGreaterThanOrEqual(3);
  });

  // `line` and `line-strong` are decorative separators, never the only way a
  // control or state is identified, so they are exempt from 1.4.11.
});
