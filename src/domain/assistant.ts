/**
 * Climate assistant contract, shared by the server and the browser.
 *
 * An answer is exactly one of three states, each drawn by its own component so
 * that retrieved text can never be presented as AI-written:
 * - `generated`: written by the AI provider from retrieved passages, claim by claim,
 *   every claim citing passages that were supplied to it;
 * - `passages`: retrieved text shown word for word, because no AI answer is available;
 * - `no_answer`: nothing in the knowledge base reliably answers the question.
 */
import { z } from "zod";

export const QUESTION_MAX_LENGTH = 500;

export const assistantRequestSchema = z.object({
  question: z
    .string()
    .transform((value) => value.replace(/\s+/g, " ").trim())
    .pipe(
      z
        .string()
        .min(1, "Type a question first.")
        .max(QUESTION_MAX_LENGTH, `Questions can be up to ${QUESTION_MAX_LENGTH} characters.`),
    ),
});

export type SourceKind = "project" | "tree" | "guide" | "note" | "publication";

/** Where a passage comes from, as shown under an answer. */
export type Source = {
  /** Stable source ID, e.g. `project:entoto-ridge-native-canopy` or `note:egox-records`. */
  id: string;
  kind: SourceKind;
  title: string;
  publisher: string;
  /** Section of the source the passage comes from. */
  section: string | null;
  /** An E-GOX page (project or tree record, or the About page's knowledge list). */
  href: string | null;
  /** The original publication. Opened from the title; never printed in the chat. */
  url: string | null;
};

/** A retrieved passage, numbered in the order it was shown to the AI (1-based). */
export type CitedPassage = { n: number; text: string; source: Source };

export type Claim = { text: string; cites: number[] };

/** Why the AI did not write the answer. */
export type PassagesReason =
  | "not_configured"
  | "quota_paused"
  | "site_limit"
  | "provider_error"
  | "timeout"
  | "invalid_response";

export type AssistantAnswer =
  | {
      state: "generated";
      question: string;
      claims: Claim[];
      /** What the sources do not settle, in the AI's words; null when nothing is missing. */
      uncertainty: string | null;
      passages: CitedPassage[];
      provider: { name: "Gemini"; model: string };
    }
  | {
      state: "passages";
      question: string;
      reason: PassagesReason;
      passages: CitedPassage[];
    }
  | {
      state: "no_answer";
      question: string;
      /** `not_found`: nothing relevant was retrieved; `insufficient`: the AI found the passages do not answer it. */
      reason: "not_found" | "insufficient";
    };

export const PASSAGES_REASON_TEXT: Record<PassagesReason, string> = {
  not_configured: "AI answers are switched off on this site.",
  quota_paused: "The free AI allowance is used up for now.",
  site_limit: "The site's AI allowance is used up for now.",
  provider_error: "The AI service did not respond.",
  timeout: "The AI service took too long to respond.",
  invalid_response: "The AI's reply could not be checked against the sources.",
};

/** What the browser needs to describe the assistant before the first question. */
export type AssistantInfo = {
  /** Whether questions are sent to an external AI provider. */
  provider: { name: "Gemini"; model: string } | null;
  counts: { projects: number; trees: number; guides: number; publications: number };
};

export type AssistantError = { error: string; retryAfter?: number };
