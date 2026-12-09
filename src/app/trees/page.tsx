import type { Metadata } from "next";
import { SectionInProgress } from "@/components/layout/section-in-progress";

export const metadata: Metadata = { title: "Trees" };

export default function TreesPage() {
  return (
    <SectionInProgress
      eyebrow="Trees"
      title="Follow a tree from planting onwards"
      lede="Every tree has a public identity, a QR code and a dated monitoring history."
      phase={4}
    />
  );
}
