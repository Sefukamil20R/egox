"use client";

import { Check, Copy, Quote, SearchX, Sparkles } from "lucide-react";
import { useState } from "react";
import { type AssistantAnswer, PASSAGES_REASON_TEXT } from "@/domain/assistant";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { SourceList, sourceAnchor, summarizeSources } from "./source-list";

type Generated = Extract<AssistantAnswer, { state: "generated" }>;
type Passages = Extract<AssistantAnswer, { state: "passages" }>;
type NoAnswer = Extract<AssistantAnswer, { state: "no_answer" }>;

/** The label that says, before anything else, what kind of answer this is. */
function StateLabel({
  tone,
  icon: Icon,
  children,
}: {
  tone: "ai" | "text" | "none";
  icon: typeof Sparkles;
  children: React.ReactNode;
}) {
  return (
    <p
      className={cn(
        "inline-flex h-7 shrink-0 items-center gap-1.5 rounded-full px-3 text-xs font-semibold",
        tone === "ai" && "bg-canopy-950 text-lime",
        tone === "text" && "border border-line-strong bg-white text-ink",
        tone === "none" && "bg-cloud text-ink-soft",
      )}
    >
      <Icon aria-hidden="true" className="size-3.5" />
      {children}
    </p>
  );
}

function useHighlight(entry: string) {
  const [highlighted, setHighlighted] = useState<number | null>(null);
  const show = (n: number) => {
    setHighlighted(n);
    const target = document.getElementById(sourceAnchor(entry, n));
    target?.scrollIntoView({ block: "nearest", behavior: "smooth" });
    target?.focus({ preventScroll: true });
    window.setTimeout(() => setHighlighted((current) => (current === n ? null : current)), 2400);
  };
  return { highlighted, show };
}

/** `compact` stacks the answer above its sources, for the floating panel. */
function Layout({
  body,
  sources,
  compact,
}: {
  body: React.ReactNode;
  sources: React.ReactNode;
  compact?: boolean;
}) {
  return (
    <div
      className={cn(
        "grid grid-cols-1",
        compact ? "mt-4 gap-5" : "mt-6 gap-8 lg:grid-cols-12 lg:gap-12",
      )}
    >
      <div className={cn(!compact && "lg:col-span-7")}>{body}</div>
      <aside className={cn(!compact && "lg:col-span-5")} aria-label="Sources for this answer">
        <p className="mb-3 text-sm font-semibold text-ink">Sources</p>
        {sources}
      </aside>
    </div>
  );
}

export function GeneratedAnswer({
  answer,
  entry,
  compact,
}: {
  answer: Generated;
  entry: string;
  compact?: boolean;
}) {
  const { highlighted, show } = useHighlight(entry);
  const [copied, setCopied] = useState(false);
  const copy = async () => {
    const lines = answer.claims.map((c) => `${c.text} [${c.cites.join(", ")}]`);
    const sources = answer.passages.map(
      (p) =>
        `[${p.n}] ${p.source.title}, ${p.source.publisher}${p.source.section ? `, ${p.source.section}` : ""}`,
    );
    await navigator.clipboard.writeText([...lines, "", ...sources].join("\n"));
    setCopied(true);
    window.setTimeout(() => setCopied(false), 2000);
  };

  return (
    <>
      <div className="flex flex-wrap items-center gap-3">
        <StateLabel tone="ai" icon={Sparkles}>
          AI answer · {answer.provider.name}
        </StateLabel>
        <span className="text-[0.8125rem] text-ink-muted">
          Written by {answer.provider.model} from {summarizeSources(answer.passages)}, with each
          sentence numbered to its source.
        </span>
      </div>
      <Layout
        body={
          <div>
            <div
              className={cn(
                "leading-relaxed text-ink",
                compact ? "space-y-3 text-[0.9375rem]" : "space-y-4 text-[1.0625rem]",
              )}
            >
              {answer.claims.map((claim, i) => (
                <p key={i}>
                  {claim.text}
                  {claim.cites.map((n) => (
                    <button
                      key={n}
                      type="button"
                      onClick={() => show(n)}
                      aria-label={`Source ${n}`}
                      className="ml-1 inline-flex h-5 min-w-5 -translate-y-1.5 items-center justify-center rounded-full bg-lime-soft px-1.5 align-baseline font-mono text-[0.6875rem] font-semibold text-lime-ink transition-colors hover:bg-lime focus-visible:ring-2 focus-visible:ring-canopy-600 focus-visible:outline-none"
                    >
                      {n}
                    </button>
                  ))}
                </p>
              ))}
            </div>
            {answer.uncertainty && (
              <div className="mt-6 rounded-2xl border border-dashed border-line-strong px-5 py-4">
                <p className="text-sm font-semibold text-ink">Not settled by the sources</p>
                <p className="mt-1.5 text-[0.9375rem] text-ink-soft">{answer.uncertainty}</p>
              </div>
            )}
            <Button type="button" variant="outline" size="sm" onClick={copy} className="mt-6">
              {copied ? (
                <Check aria-hidden="true" className="motion-safe:animate-[plant_0.35s_ease-out]" />
              ) : (
                <Copy aria-hidden="true" />
              )}
              <span aria-live="polite">
                {copied ? "Copied with sources" : "Copy answer with sources"}
              </span>
            </Button>
          </div>
        }
        sources={<SourceList entry={entry} passages={answer.passages} highlighted={highlighted} />}
        compact={compact}
      />
    </>
  );
}

export function PassagesAnswer({
  answer,
  entry,
  compact,
}: {
  answer: Passages;
  entry: string;
  compact?: boolean;
}) {
  const { highlighted, show } = useHighlight(entry);
  return (
    <>
      <div className="flex flex-wrap items-center gap-3">
        <StateLabel tone="text" icon={Quote}>
          Matching passages · not AI-written
        </StateLabel>
        <span className="text-[0.8125rem] text-ink-muted">
          {PASSAGES_REASON_TEXT[answer.reason]} These are the closest passages, word for word, from{" "}
          {summarizeSources(answer.passages)}.
        </span>
      </div>
      <Layout
        body={
          <ol className="space-y-4">
            {answer.passages.map((p) => (
              <li key={p.n}>
                <blockquote
                  className={cn(
                    "relative rounded-2xl bg-cloud leading-relaxed text-ink",
                    compact
                      ? "py-3 pr-4 pl-11 text-[0.875rem]"
                      : "py-4 pr-5 pl-12 text-[0.9375rem]",
                  )}
                >
                  <button
                    type="button"
                    onClick={() => show(p.n)}
                    aria-label={`Source ${p.n}: ${p.source.title}`}
                    className="absolute top-3.5 left-3.5 flex size-6 items-center justify-center rounded-full bg-white font-mono text-[0.6875rem] font-semibold text-ink ring-1 ring-line-strong hover:ring-ink focus-visible:ring-2 focus-visible:ring-canopy-600 focus-visible:outline-none"
                  >
                    {p.n}
                  </button>
                  {p.text}
                </blockquote>
              </li>
            ))}
          </ol>
        }
        sources={<SourceList entry={entry} passages={answer.passages} highlighted={highlighted} />}
        compact={compact}
      />
    </>
  );
}

export function NoAnswer({
  answer,
  suggestions,
  onAsk,
  compact,
}: {
  answer: NoAnswer;
  suggestions: readonly string[];
  onAsk: (question: string) => void;
  compact?: boolean;
}) {
  return (
    <>
      <StateLabel tone="none" icon={SearchX}>
        No reliable answer
      </StateLabel>
      <div className={cn("max-w-2xl", compact ? "mt-4" : "mt-6")}>
        <p
          className={cn(
            "leading-relaxed text-ink",
            compact ? "text-[0.9375rem]" : "text-[1.0625rem]",
          )}
        >
          {answer.reason === "insufficient"
            ? "The closest sources mention this topic but don't actually answer the question, so there is no answer to give."
            : "The E-GOX knowledge base doesn't cover this. It holds the project and tree records, a few E-GOX guides and a short list of reviewed publications, and nothing in them matches closely enough."}
        </p>
        <p className="mt-5 text-sm font-semibold text-ink">Questions it can answer</p>
        <ul className="mt-3 flex flex-wrap gap-2">
          {suggestions.slice(0, 3).map((q) => (
            <li key={q}>
              <button
                type="button"
                onClick={() => onAsk(q)}
                className="min-h-9 rounded-full border border-line-strong bg-white px-3.5 py-1.5 text-left text-sm text-ink transition-colors outline-none hover:border-canopy-600 hover:text-canopy-600 focus-visible:ring-2 focus-visible:ring-canopy-600"
              >
                {q}
              </button>
            </li>
          ))}
        </ul>
      </div>
    </>
  );
}

/**
 * Shown while an answer is on its way: the shape of the answer and its
 * sources, so the page does not jump when it arrives. It claims no progress
 * the client cannot see; the server checks every source in one step.
 */
export function PendingAnswer({
  sourceTotal,
  compact,
}: {
  sourceTotal?: number;
  compact?: boolean;
}) {
  return (
    <div aria-hidden="true">
      <p className="inline-flex h-7 items-center gap-2.5 rounded-full bg-cloud px-3 text-xs font-semibold text-ink-soft">
        <span className="relative h-1 w-10 overflow-hidden rounded-full bg-cloud-strong">
          <span className="absolute inset-y-0 left-0 w-1/2 rounded-full bg-canopy-600 motion-safe:animate-sweep" />
        </span>
        {sourceTotal ? `Checking ${sourceTotal} sources` : "Checking the sources"}
      </p>
      <div
        className={cn(
          "grid grid-cols-1",
          compact ? "mt-4 gap-4" : "mt-6 gap-8 lg:grid-cols-12 lg:gap-12",
        )}
      >
        <div className={cn("space-y-3", !compact && "lg:col-span-7")}>
          {["w-full", "w-[94%]", "w-[86%]", "w-2/3"].map((width) => (
            <span
              key={width}
              className={cn("block h-3.5 rounded-full bg-cloud motion-safe:animate-pulse", width)}
            />
          ))}
        </div>
        {!compact && (
          <div className="space-y-2.5 lg:col-span-5">
            {[0, 1].map((i) => (
              <span
                key={i}
                className="block h-[4.75rem] rounded-2xl border border-line bg-white motion-safe:animate-pulse"
              />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
