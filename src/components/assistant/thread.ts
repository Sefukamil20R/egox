"use client";

import { useCallback, useState } from "react";
import type { AssistantAnswer, AssistantError } from "@/domain/assistant";

/**
 * The one client for the climate assistant, shared by the full page and the
 * floating panel: the request to POST /api/assistant, the conversation state,
 * and the hand-over from the panel to the full page.
 */

export const EXAMPLE_QUESTIONS = [
  "Which trees need attention?",
  "How is tree EGX-T-W4NZ2A doing?",
  "What are the benefits of agroforestry for farmers?",
  "How much has Ethiopia warmed since 1970?",
  "When is the main rainy season in Ethiopia?",
  "What does a paused project mean?",
] as const;

/** The same questions, grouped by what answers them. */
export const EXAMPLE_GROUPS = [
  {
    title: "From the records",
    hint: "Projects, trees and their monitoring visits",
    questions: [EXAMPLE_QUESTIONS[0], EXAMPLE_QUESTIONS[1], EXAMPLE_QUESTIONS[5]],
  },
  {
    title: "Climate and land",
    hint: "E-GOX guides and reviewed publications",
    questions: [EXAMPLE_QUESTIONS[2], EXAMPLE_QUESTIONS[3], EXAMPLE_QUESTIONS[4]],
  },
] as const;

export const MAX_ENTRIES = 20;

export type Entry = {
  id: string;
  question: string;
  status: "pending" | "done" | "error";
  answer?: AssistantAnswer;
  error?: string;
};

export async function askAssistant(question: string): Promise<AssistantAnswer> {
  let response: Response;
  try {
    response = await fetch("/api/assistant", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ question }),
    });
  } catch {
    throw new Error("Couldn't reach E-GOX. Check your connection and try again.");
  }
  if (!response.ok) {
    const body = (await response.json().catch(() => null)) as AssistantError | null;
    const wait = body?.retryAfter ? ` Try again in ${body.retryAfter} seconds.` : "";
    throw new Error(`${body?.error ?? "Something went wrong."}${wait}`);
  }
  return (await response.json()) as AssistantAnswer;
}

export function announcementFor(answer: AssistantAnswer): string {
  if (answer.state === "generated") return "AI answer ready, with sources.";
  if (answer.state === "passages") return "Matching passages ready. They are not AI-written.";
  return "No reliable answer in the knowledge base.";
}

/** Conversation state and actions. Nothing is stored beyond this component tree. */
export function useAssistantThread(initial: Entry[] = []) {
  const [entries, setEntries] = useState<Entry[]>(initial);
  const [announcement, setAnnouncement] = useState("");
  const busy = entries.some((e) => e.status === "pending");

  const run = useCallback(async (id: string, question: string) => {
    try {
      const answer = await askAssistant(question);
      setEntries((list) => list.map((e) => (e.id === id ? { ...e, status: "done", answer } : e)));
      setAnnouncement(announcementFor(answer));
    } catch (error) {
      const message = error instanceof Error ? error.message : "Something went wrong.";
      setEntries((list) =>
        list.map((e) => (e.id === id ? { ...e, status: "error", error: message } : e)),
      );
      setAnnouncement(message);
    }
  }, []);

  const submit = useCallback(
    (question: string) => {
      if (busy) return;
      const id = `q-${crypto.randomUUID().slice(0, 8)}`;
      setEntries((list) =>
        [...list, { id, question, status: "pending" as const }].slice(-MAX_ENTRIES),
      );
      setAnnouncement("Checking the sources…");
      void run(id, question);
    },
    [busy, run],
  );

  const retry = useCallback(
    (entry: Entry) => {
      if (busy) return;
      setEntries((list) =>
        list.map((e) => (e.id === entry.id ? { ...e, status: "pending", error: undefined } : e)),
      );
      void run(entry.id, entry.question);
    },
    [busy, run],
  );

  return { entries, setEntries, busy, announcement, submit, retry };
}

/**
 * Hand-over from the floating panel to /assistant. The conversation goes into
 * this tab's sessionStorage only: it never reaches the server, is read once by
 * the full page, and disappears when the tab closes.
 */
const HANDOVER_KEY = "egox:assistant-handover";

export function saveHandover(entries: Entry[]): void {
  const finished = entries.filter((e) => e.status === "done" && e.answer);
  try {
    if (finished.length > 0) sessionStorage.setItem(HANDOVER_KEY, JSON.stringify(finished));
    else sessionStorage.removeItem(HANDOVER_KEY);
  } catch {
    // Storage can be unavailable (private mode, quota); the full page then starts empty.
  }
}

/** Reads and clears the hand-over. Malformed data is ignored. */
export function takeHandover(): Entry[] {
  let raw: string | null = null;
  try {
    raw = sessionStorage.getItem(HANDOVER_KEY);
    sessionStorage.removeItem(HANDOVER_KEY);
  } catch {
    return [];
  }
  if (!raw) return [];
  try {
    const data: unknown = JSON.parse(raw);
    if (!Array.isArray(data)) return [];
    return data
      .filter(
        (e): e is Entry =>
          typeof e === "object" &&
          e !== null &&
          typeof e.id === "string" &&
          typeof e.question === "string" &&
          e.status === "done" &&
          typeof e.answer === "object" &&
          e.answer !== null &&
          ["generated", "passages", "no_answer"].includes(e.answer.state),
      )
      .slice(-MAX_ENTRIES);
  } catch {
    return [];
  }
}
