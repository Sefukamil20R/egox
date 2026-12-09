import type { Metadata } from "next";
import { SectionInProgress } from "@/components/layout/section-in-progress";

export const metadata: Metadata = { title: "Climate assistant" };

export default function AssistantPage() {
  return (
    <SectionInProgress
      eyebrow="Climate assistant"
      title="Ask a question, see the source"
      lede="Answers come from a small, clearly identified knowledge base, with sources shown for every answer."
      phase={7}
    />
  );
}
