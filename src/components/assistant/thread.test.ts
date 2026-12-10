import { beforeEach, describe, expect, it } from "vitest";
import type { AssistantAnswer } from "@/domain/assistant";
import { isLauncherHidden } from "./assistant-launcher";
import { type Entry, MAX_ENTRIES, saveHandover, takeHandover } from "./thread";

// A minimal sessionStorage for the Node test environment.
const store = new Map<string, string>();
globalThis.sessionStorage = {
  getItem: (k: string) => store.get(k) ?? null,
  setItem: (k: string, v: string) => void store.set(k, v),
  removeItem: (k: string) => void store.delete(k),
  clear: () => store.clear(),
  key: () => null,
  length: 0,
} as Storage;

const answer: AssistantAnswer = { state: "no_answer", question: "Q", reason: "not_found" };
const done = (id: string): Entry => ({ id, question: `Q ${id}`, status: "done", answer });

beforeEach(() => store.clear());

describe("hand-over to the full assistant", () => {
  it("carries finished questions once, then clears", () => {
    saveHandover([
      done("a"),
      { id: "b", question: "pending", status: "pending" },
      { id: "c", question: "failed", status: "error", error: "x" },
    ]);
    expect(takeHandover().map((e) => e.id)).toEqual(["a"]);
    expect(takeHandover()).toEqual([]);
    expect(store.size).toBe(0);
  });

  it("stores nothing when there is nothing finished", () => {
    saveHandover([{ id: "b", question: "pending", status: "pending" }]);
    expect(store.size).toBe(0);
  });

  it("ignores malformed or tampered data", () => {
    store.set("egox:assistant-handover", "not json");
    expect(takeHandover()).toEqual([]);
    store.set(
      "egox:assistant-handover",
      JSON.stringify([
        { id: "x", question: "Q", status: "done", answer: { state: "made_up" } },
        { id: "y", question: 5, status: "done", answer },
        done("z"),
      ]),
    );
    expect(takeHandover().map((e) => e.id)).toEqual(["z"]);
  });

  it("keeps at most the latest entries", () => {
    saveHandover(Array.from({ length: MAX_ENTRIES + 5 }, (_, i) => done(String(i))));
    const taken = takeHandover();
    expect(taken).toHaveLength(MAX_ENTRIES);
    expect(taken.at(-1)?.id).toBe(String(MAX_ENTRIES + 4));
  });
});

describe("launcher exclusions", () => {
  it("hides on the full assistant, the full-height map and print tags only", () => {
    for (const path of ["/assistant", "/map", "/trees/EGX-T-W4NZ2A/tag"]) {
      expect(isLauncherHidden(path)).toBe(true);
    }
    for (const path of ["/", "/projects", "/trees", "/trees/EGX-T-W4NZ2A", "/about"]) {
      expect(isLauncherHidden(path)).toBe(false);
    }
  });
});
