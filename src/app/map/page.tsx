import type { Metadata } from "next";
import { SectionInProgress } from "@/components/layout/section-in-progress";

export const metadata: Metadata = { title: "Map" };

export default function MapPage() {
  return (
    <SectionInProgress
      eyebrow="Map"
      title="Where the projects are"
      lede="An interactive map of sample projects, with a synchronized list."
      phase={5}
    />
  );
}
