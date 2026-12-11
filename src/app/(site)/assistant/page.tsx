import type { Metadata } from "next";
import { AssistantDesk } from "@/components/assistant/assistant-desk";
import { assistantInfo } from "@/server/assistant";
import { getDb } from "@/server/db";

export const metadata: Metadata = {
  title: "Climate assistant",
  description:
    "Ask about E-GOX projects, trees and the climate behind them. Answers come from the records and reviewed sources, and show where every claim comes from.",
};

export default async function AssistantPage({ searchParams }: PageProps<"/assistant">) {
  const [info, { q }] = await Promise.all([assistantInfo(await getDb()), searchParams]);
  // Only the site's own example questions are asked from a link; the desk checks.
  return <AssistantDesk info={info} requested={typeof q === "string" ? q : undefined} />;
}
