import type { Metadata } from "next";
import { AssistantDesk } from "@/components/assistant/assistant-desk";
import { assistantInfo } from "@/server/assistant";
import { getDb } from "@/server/db";

export const metadata: Metadata = {
  title: "Climate assistant",
  description:
    "Ask about E-GOX projects, trees and the climate behind them. Answers come from the records and reviewed sources, and show where every claim comes from.",
};

export default async function AssistantPage() {
  const info = await assistantInfo(await getDb());
  return <AssistantDesk info={info} />;
}
