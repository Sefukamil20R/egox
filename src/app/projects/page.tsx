import type { Metadata } from "next";
import { SectionInProgress } from "@/components/layout/section-in-progress";

export const metadata: Metadata = { title: "Projects" };

export default function ProjectsPage() {
  return (
    <SectionInProgress
      eyebrow="Projects"
      title="Environmental initiatives across Ethiopia"
      lede="Browse sample projects by category, status and region."
      phase={3}
    />
  );
}
