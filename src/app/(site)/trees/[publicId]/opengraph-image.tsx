import { ImageResponse } from "next/og";
import { formatCalendarDate } from "@/domain/calendar-date";
import { normalizeTreePublicId } from "@/domain/identifiers";
import { TREE_STATUS_INFO } from "@/domain/tree";
import { ringPath, ringSeed, visitRings } from "@/domain/visit-rings";
import { getDb } from "@/server/db";
import {
  OG,
  OG_HEADLINE,
  ogFonts,
  OG_CONDITION_COLOR,
  OG_CONTENT_TYPE,
  OG_SIZE,
  OgFrame,
} from "@/server/og/frame";
import { getTreeProfile } from "@/server/repositories/trees";

export const alt = "An E-GOX tree and its visit rings";
export const size = OG_SIZE;
export const contentType = OG_CONTENT_TYPE;

/** A tree's link preview: its species, ID and latest condition, with its visit rings. */
export default async function TreeImage({ params }: { params: Promise<{ publicId: string }> }) {
  const { publicId } = await params;
  const tree =
    normalizeTreePublicId(publicId) === publicId
      ? await getTreeProfile(await getDb(), publicId)
      : null;
  const rings = tree ? visitRings(tree.plantedOn, tree.events) : [];
  const seed = ringSeed(publicId);
  return new ImageResponse(
    <OgFrame
      footer={tree ? `${tree.locality}, ${tree.region}` : "E-GOX trees"}
      aside={
        rings.length > 0 ? (
          <svg width="380" height="380" viewBox="0 0 200 200">
            <circle cx="100" cy="100" r="94" fill="rgba(255,255,255,0.04)" />
            {rings.map((ring, index) => (
              <path
                key={ring.id}
                d={ringPath(100, 100, ring.radius * 90, seed, 0.028)}
                fill="none"
                stroke={OG_CONDITION_COLOR[ring.condition]}
                strokeWidth={index === rings.length - 1 ? 4.5 : 2.4}
              />
            ))}
            <circle cx="100" cy="100" r="4.6" fill={OG.lime} />
          </svg>
        ) : undefined
      }
    >
      {tree ? (
        <div style={{ display: "flex", flexDirection: "column" }}>
          <div style={{ display: "flex", fontSize: 28, color: OG.mint, fontFamily: "monospace" }}>
            {tree.publicId}
          </div>
          <div
            style={{
              display: "flex",
              marginTop: 16,
              fontSize: 80,
              fontWeight: 800,
              fontStyle: "italic",
              lineHeight: 1.02,
              letterSpacing: -2,
            }}
          >
            {tree.species}
          </div>
          <div style={{ display: "flex", marginTop: 26, fontSize: 28, color: OG.mint }}>
            Planted {formatCalendarDate(tree.plantedOn)} · {rings.length}{" "}
            {rings.length === 1 ? "visit" : "visits"}
          </div>
          <div
            style={{ display: "flex", alignItems: "center", gap: 14, marginTop: 22, fontSize: 28 }}
          >
            <div
              style={{
                width: 16,
                height: 16,
                borderRadius: 999,
                background: OG_CONDITION_COLOR[tree.status],
              }}
            />
            {TREE_STATUS_INFO[tree.status].label}
          </div>
        </div>
      ) : (
        <div style={{ display: "flex", fontSize: 80, ...OG_HEADLINE }}>Tree not found</div>
      )}
    </OgFrame>,
    { ...size, fonts: await ogFonts() },
  );
}
