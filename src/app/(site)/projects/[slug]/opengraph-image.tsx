import { ImageResponse } from "next/og";
import { PROJECT_CATEGORY_INFO, PROJECT_STATUS_INFO } from "@/domain/project";
import { PROJECT_SLUG_PATTERN } from "@/domain/identifiers";
import { getDb } from "@/server/db";
import { OG, OG_HEADLINE, ogFonts, OG_CONTENT_TYPE, OG_SIZE, OgFrame } from "@/server/og/frame";
import { getProjectBySlug } from "@/server/repositories/projects";

export const alt = "An E-GOX project";
export const size = OG_SIZE;
export const contentType = OG_CONTENT_TYPE;

const STATUS_COLOR: Record<string, string> = {
  planned: "#a7b6b2",
  in_progress: "#b7f36b",
  completed: "#5fd6c4",
  paused: "#f5b83d",
};

/** A project's link preview, from its record. */
export default async function ProjectImage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const project = PROJECT_SLUG_PATTERN.test(slug)
    ? await getProjectBySlug(await getDb(), slug)
    : null;
  return new ImageResponse(
    <OgFrame footer={project ? `${project.locality}, ${project.region}` : "E-GOX projects"}>
      {project ? (
        <div style={{ display: "flex", flexDirection: "column" }}>
          <div style={{ display: "flex", fontSize: 28, color: OG.mint }}>
            {PROJECT_CATEGORY_INFO[project.category].label} · {project.region}
          </div>
          <div
            style={{
              display: "flex",
              marginTop: 18,
              fontSize: 78,
              fontWeight: 800,
              lineHeight: 1.02,
              letterSpacing: -2.5,
            }}
          >
            {project.name}
          </div>
          <div
            style={{ display: "flex", alignItems: "center", gap: 14, marginTop: 34, fontSize: 28 }}
          >
            <div
              style={{
                width: 16,
                height: 16,
                borderRadius: 999,
                background: STATUS_COLOR[project.status],
              }}
            />
            {PROJECT_STATUS_INFO[project.status].label}
          </div>
        </div>
      ) : (
        <div style={{ display: "flex", fontSize: 80, ...OG_HEADLINE }}>Project not found</div>
      )}
    </OgFrame>,
    { ...size, fonts: await ogFonts() },
  );
}
