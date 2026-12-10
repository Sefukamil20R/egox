import "server-only";
import type { AssistantAnswer, AssistantInfo } from "@/domain/assistant";
import type { Database } from "@/server/db/connection";
import { getServerEnv } from "@/server/env";
import { answerQuestion } from "./answer";
import { createGeminiProvider } from "./gemini";
import { loadKnowledgeDocuments, staticPassages } from "./knowledge";
import type { AnswerProvider } from "./provider";
import { recordPassages } from "./record-passages";

const globalForProvider = globalThis as unknown as { egoxAnswerProvider?: AnswerProvider | null };

/** The configured provider, or null in retrieval-only mode. */
export function getAnswerProvider(): AnswerProvider | null {
  if (globalForProvider.egoxAnswerProvider === undefined) {
    const { gemini } = getServerEnv();
    globalForProvider.egoxAnswerProvider = gemini.configured
      ? createGeminiProvider(gemini.apiKey, gemini.model)
      : null;
  }
  return globalForProvider.egoxAnswerProvider;
}

export async function askAssistant(db: Database, question: string): Promise<AssistantAnswer> {
  return answerQuestion(question, {
    db,
    provider: getAnswerProvider(),
    limits: getServerEnv().assistantLimits,
    passages: [...staticPassages(), ...(await recordPassages(db))],
  });
}

export async function assistantInfo(db: Database): Promise<AssistantInfo> {
  const provider = getAnswerProvider();
  const records = await recordPassages(db);
  const docs = loadKnowledgeDocuments();
  return {
    provider: provider ? { name: provider.name, model: provider.model } : null,
    counts: {
      projects: records.filter((p) => p.source.kind === "project").length,
      trees: records.filter((p) => p.source.kind === "tree").length,
      guides: docs.filter((d) => d.kind === "note").length + 1,
      publications: docs.filter((d) => d.kind === "publication").length,
    },
  };
}
