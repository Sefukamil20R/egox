/**
 * Okapi BM25 over short passages, with an IDF-weighted query coverage score.
 *
 * Text is lowercased and split on anything that is not a Unicode letter or
 * digit. Stop words are dropped, and plurals are folded with the Harman
 * "S" stemmer (trees → tree, nurseries → nursery), which is predictable and
 * easy to explain. There is no other stemming.
 */

export const BM25_K1 = 1.2;
export const BM25_B = 0.75;

const STOP_WORDS = new Set(
  (
    "a an and any are as at be been but by can could did do does doing for from had has have how " +
    "i if in into is it its me my no not of on or our please should so tell than that the their them " +
    "then there these they this those to us was we were what when where which who whom why will " +
    "with would you your about also just more most much some such very s t e g"
  ).split(" "),
);

/** Harman's S stemmer: folds common English plurals only. */
export function stem(term: string): string {
  if (term.length <= 3 || !/^\p{L}+$/u.test(term)) return term;
  if (term.endsWith("ies") && !/[ae]ies$/.test(term)) return `${term.slice(0, -3)}y`;
  if (term.endsWith("es") && !/[aeo]es$/.test(term)) return term.slice(0, -1);
  if (term.endsWith("s") && !/[us]s$/.test(term)) return term.slice(0, -1);
  return term;
}

/** Searchable terms of a text, in order, with repeats. */
export function tokenize(text: string): string[] {
  return text
    .toLowerCase()
    .split(/[^\p{L}\p{N}]+/u)
    .filter((term) => term.length > 0 && !STOP_WORDS.has(term))
    .map(stem);
}

export type Bm25Index = {
  docCount: number;
  avgLength: number;
  docs: { terms: Map<string, number>; length: number }[];
  docFreq: Map<string, number>;
};

export function buildIndex(texts: string[]): Bm25Index {
  const docFreq = new Map<string, number>();
  const docs = texts.map((text) => {
    const tokens = tokenize(text);
    const terms = new Map<string, number>();
    for (const token of tokens) terms.set(token, (terms.get(token) ?? 0) + 1);
    for (const term of terms.keys()) docFreq.set(term, (docFreq.get(term) ?? 0) + 1);
    return { terms, length: tokens.length };
  });
  const total = docs.reduce((sum, doc) => sum + doc.length, 0);
  return { docCount: docs.length, avgLength: docs.length ? total / docs.length : 0, docs, docFreq };
}

/** Non-negative IDF: ln(1 + (N − n + 0.5) / (n + 0.5)). Unknown terms get the highest value. */
export function idf(index: Bm25Index, term: string): number {
  const n = index.docFreq.get(term) ?? 0;
  return Math.log(1 + (index.docCount - n + 0.5) / (n + 0.5));
}

export type Bm25Score = {
  doc: number;
  score: number;
  /** Share of the query's IDF weight whose terms occur in the passage, 0–1. */
  coverage: number;
};

/** Scores every passage against the query's distinct terms. */
export function scoreAll(index: Bm25Index, query: string): Bm25Score[] {
  const terms = [...new Set(tokenize(query))];
  const weights = terms.map((term) => idf(index, term));
  const totalWeight = weights.reduce((sum, w) => sum + w, 0);
  return index.docs.map((doc, i) => {
    let score = 0;
    let matched = 0;
    terms.forEach((term, t) => {
      const tf = doc.terms.get(term);
      if (!tf) return;
      const w = weights[t] ?? 0;
      const norm = 1 - BM25_B + BM25_B * (doc.length / (index.avgLength || 1));
      score += (w * (tf * (BM25_K1 + 1))) / (tf + BM25_K1 * norm);
      matched += w;
    });
    return { doc: i, score, coverage: totalWeight > 0 ? matched / totalWeight : 0 };
  });
}
