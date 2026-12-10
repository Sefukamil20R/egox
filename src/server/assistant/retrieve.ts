import { buildIndex, scoreAll } from "./bm25";
import type { Passage } from "./passages";

/**
 * Picks the passages that answer a question, or none.
 *
 * The gate needs both a BM25 score and IDF-weighted coverage: most of what
 * makes the question specific must appear in the passage. A question that only
 * shares common words ("Ethiopia", "tree") with the knowledge base is refused
 * rather than answered from loosely related text. Thresholds are calibrated on
 * the committed question set in `retrieve.test.ts`.
 */
export const RETRIEVAL = {
  minScore: 2,
  minCoverage: 0.5,
  /** Further passages must score at least this share of the best one. */
  relativeScore: 0.45,
  maxPassages: 5,
} as const;

export type Retrieved = { passage: Passage; score: number; coverage: number };

export function retrieve(passages: Passage[], question: string): Retrieved[] {
  if (passages.length === 0) return [];
  const index = buildIndex(passages.map((p) => p.searchText));
  const scored = scoreAll(index, question)
    .filter((s) => s.score >= RETRIEVAL.minScore && s.coverage >= RETRIEVAL.minCoverage)
    .sort((a, b) => b.score - a.score);
  const best = scored[0];
  if (!best) return [];
  return scored
    .filter((s) => s.score >= best.score * RETRIEVAL.relativeScore)
    .slice(0, RETRIEVAL.maxPassages)
    .flatMap((s) => {
      const passage = passages[s.doc];
      return passage ? [{ passage, score: s.score, coverage: s.coverage }] : [];
    });
}
