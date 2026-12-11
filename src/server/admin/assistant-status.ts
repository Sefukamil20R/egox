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
import { RECOMMENDED_GEMINI_MODEL } from "@/server/env.schema";

/**
 * What the management dashboard shows about the climate assistant. It never
 * includes the API key, and it reads usage without spending any quota.
 */
export type AssistantStatus = {
  provider:
    | { configured: true; name: "Gemini"; model: string; olderGeneration: boolean }
    | { configured: false; reason: string };
  recommendedModel: string;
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

/** Gemini 1.x and 2.x models are being retired; Google answers 404 for retired ones. */
export function isOlderGeminiGeneration(model: string): boolean {
  return /^(models\/)?gemini-[12]\./.test(model);
}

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
          olderGeneration: isOlderGeminiGeneration(env.gemini.model),
        }
      : { configured: false, reason: env.gemini.reason },
    recommendedModel: RECOMMENDED_GEMINI_MODEL,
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
