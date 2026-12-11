import { ImageResponse } from "next/og";
import { OG, OG_HEADLINE, ogFonts, OG_CONTENT_TYPE, OG_SIZE, OgFrame } from "@/server/og/frame";

export const alt = "E-GOX: an open record of environmental work in Ethiopia";
export const size = OG_SIZE;
export const contentType = OG_CONTENT_TYPE;

/** The site's default link preview. */
export default async function OpenGraphImage() {
  return new ImageResponse(
    <OgFrame footer="Ethiopia Green Opportunity Exchange">
      <div
        style={{
          display: "flex",
          flexDirection: "column",
          fontSize: 92,
          fontWeight: 800,
          lineHeight: 0.98,
          letterSpacing: -3,
        }}
      >
        <span>Restoration</span>
        <span>you can follow.</span>
      </div>
      <div
        style={{ display: "flex", marginTop: 28, fontSize: 30, color: OG.mint, lineHeight: 1.35 }}
      >
        Every project on the map, every tree with its own record, every visit dated.
      </div>
    </OgFrame>,
    { ...size, fonts: await ogFonts() },
  );
}
