import "server-only";
import { loadKnowledgeDocuments } from "@/server/assistant/knowledge";
import {
  geminiCallsToday,
  geminiPausedUntil,
  msUntilPacificMidnight,
} from "@/server/assistant/quota";
import { recordPassages } from "@/server/assistant/record-passages";
import type { Database } from "@/server/db/connection";
import { getServerEnv } from "@/server/env";

/**
 * What the management dashboard shows about the climate assistant. It never
 * includes the API key, and it reads usage without spending any quota.
 */
export type AssistantStatus = {
  provider:
    { configured: true; name: "Gemini"; model: string } | { configured: false; reason: string };
  limits: { maxPerMinute: number; maxPerDay: number };
  callsToday: number;
  /** After a 429 from Google: how long AI answers stay paused, in milliseconds. */
  pausedForMs: number | null;
  /** Milliseconds until the daily cap resets (midnight Pacific time). */
  resetsInMs: number;
  records: { projects: number; trees: number };
  documents: {
    id: string;
    title: string;
    publisher: string;
    kind: "note" | "publication";
    url: string | null;
    accessedAt: string | null;
    sections: number;
  }[];
};

export async function loadAssistantStatus(
  db: Database,
  now = Date.now(),
): Promise<AssistantStatus> {
  const env = getServerEnv();
  const [records, callsToday] = await Promise.all([recordPassages(db), geminiCallsToday(db, now)]);
  return {
    provider: env.gemini.configured
      ? {
          configured: true,
          name: "Gemini",
          model: env.gemini.model,
        }
      : { configured: false, reason: env.gemini.reason },
    limits: env.assistantLimits,
    callsToday,
    pausedForMs: ((until) => (until ? until - now : null))(geminiPausedUntil(now)),
    resetsInMs: msUntilPacificMidnight(now),
    records: {
      projects: records.filter((p) => p.source.kind === "project").length,
      trees: records.filter((p) => p.source.kind === "tree").length,
    },
    documents: loadKnowledgeDocuments().map((doc) => ({
      id: doc.id,
      title: doc.title,
      publisher: doc.publisher,
      kind: doc.kind,
      url: doc.url,
      accessedAt: doc.accessedAt,
      sections: doc.sections.length,
    })),
  };
}
