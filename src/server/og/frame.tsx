import { readFile } from "node:fs/promises";
import { join } from "node:path";
import type { ReactNode } from "react";

/** Bricolage Grotesque Bold (SIL OFL, see fonts/), for preview headlines. */
export async function ogFonts() {
  const data = await readFile(
    join(process.cwd(), "src/server/og/fonts/bricolage-grotesque-latin-700-normal.woff"),
  );
  return [{ name: "Bricolage", data, weight: 700 as const, style: "normal" as const }];
}

/** Headline style for preview images. */
export const OG_HEADLINE = { fontFamily: "Bricolage", fontWeight: 700 } as const;

/** Link-preview images: 1200 × 630, the brand's canopy green with lime accents. */
export const OG_SIZE = { width: 1200, height: 630 };
export const OG_CONTENT_TYPE = "image/png";

export const OG = {
  canopy: "#03201a",
  canopyMid: "#0b3a2f",
  lime: "#b7f36b",
  mint: "#bfe3d3",
  mintMuted: "#8fb8a8",
  white: "#ffffff",
};

/** Ring colours by tree condition, on the dark canopy (hex: no CSS variables here). */
export const OG_CONDITION_COLOR: Record<string, string> = {
  planted: "#a7b6b2",
  establishing: "#5fd6c4",
  healthy: "#b7f36b",
  needs_attention: "#ee8b5e",
  lost: "#f08a7e",
};

function Mark() {
  return (
    <svg width="44" height="44" viewBox="0 0 32 32">
      <rect width="32" height="32" rx="9" fill={OG.lime} />
      <path
        d="M9.5 22.5c0-7.6 5.6-12.6 14.4-12.8-.6 8.6-5.6 13.6-12.6 13.6"
        fill="none"
        stroke={OG.canopy}
        strokeWidth="2.4"
        strokeLinecap="round"
      />
      <path d="M9.5 23.3 16.6 16" stroke={OG.canopy} strokeWidth="2.4" strokeLinecap="round" />
    </svg>
  );
}

/** The shared frame: brand at the top, content, and a footer line. */
export function OgFrame({
  children,
  aside,
  footer,
}: {
  children: ReactNode;
  aside?: ReactNode;
  footer: string;
}) {
  return (
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        flexDirection: "column",
        justifyContent: "space-between",
        padding: "56px 64px",
        background: `radial-gradient(circle at 78% 40%, ${OG.canopyMid} 0%, ${OG.canopy} 62%)`,
        color: OG.white,
        fontFamily: "sans-serif",
      }}
    >
      <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
        <Mark />
        <span style={{ fontSize: 30, fontWeight: 700, letterSpacing: -0.5 }}>E-GOX</span>
      </div>
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
        <div style={{ display: "flex", flexDirection: "column", maxWidth: aside ? 640 : 1000 }}>
          {children}
        </div>
        {aside}
      </div>
      <div style={{ display: "flex", fontSize: 22, color: OG.mintMuted }}>{footer}</div>
    </div>
  );
}
