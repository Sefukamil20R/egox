"use client";

import {
  MessageSquareText,
  ArrowRight,
  BookOpenText,
  CircleAlert,
  FileText,
  FolderTree,
  RotateCcw,
  Sprout,
} from "lucide-react";
import { useEffect, useRef } from "react";
import { Button } from "@/components/ui/button";
import type { AssistantInfo } from "@/domain/assistant";
import { cn } from "@/lib/utils";
import { GeneratedAnswer, NoAnswer, PassagesAnswer, PendingAnswer } from "./answer-views";
import { Composer } from "./composer";
import { EXAMPLE_GROUPS, EXAMPLE_QUESTIONS, takeHandover, useAssistantThread } from "./thread";

/**
 * The assistant page's interactive part. The conversation lives only in this
 * component's state: it is not saved anywhere and disappears on reload.
 *
 * Before the first question the page is a hero: the question box, and example
 * questions grouped by what answers them. Once a question is asked the hero
 * folds into a slim bar and the conversation takes the page.
 */
export function AssistantDesk({ info, requested }: { info: AssistantInfo; requested?: string }) {
  const { entries, setEntries, busy, announcement, submit, retry } = useAssistantThread();
  const composerRef = useRef<HTMLTextAreaElement>(null);
  const started = entries.length > 0;

  // A conversation continued from the floating panel, if any (read once, then
  // cleared). Otherwise an example question linked from elsewhere on the site
  // (?q=) is asked once; any other text in the link is ignored.
  const opened = useRef(false);
  useEffect(() => {
    if (opened.current) return;
    opened.current = true;
    const handed = takeHandover();
    if (handed.length > 0) {
      setEntries(handed);
      return;
    }
    if (requested && (EXAMPLE_QUESTIONS as readonly string[]).includes(requested)) {
      window.history.replaceState(null, "", "/assistant");
      submit(requested);
    }
  }, [requested, setEntries, submit]);

  const lastId = entries.at(-1)?.id;
  const lastStatus = entries.at(-1)?.status;

  // Bring the newest question to the top when it is asked and again when its
  // answer arrives: the answer changes the page height, so one scroll is not enough.
  useEffect(() => {
    if (!lastId) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    document
      .getElementById(lastId)
      ?.scrollIntoView({ block: "start", behavior: reduce ? "auto" : "smooth" });
  }, [lastId, lastStatus]);

  const sourceTotal =
    info.counts.projects + info.counts.trees + info.counts.guides + info.counts.publications;
  const strip = [
    { icon: FolderTree, value: info.counts.projects, label: "project records" },
    { icon: Sprout, value: info.counts.trees, label: "tree records" },
    { icon: FileText, value: info.counts.guides, label: "E-GOX guides" },
    { icon: BookOpenText, value: info.counts.publications, label: "reviewed publications" },
  ];

  return (
    <>
      <header className="on-dark relative overflow-hidden canopy-backdrop text-white">
        {started ? (
          <div className="page-container flex flex-wrap items-baseline justify-between gap-x-8 gap-y-1 pt-8 pb-6 md:pt-10">
            <h1 className="font-display text-display-sm font-semibold">Ask the record.</h1>
            <p className="text-sm text-mint">
              Answers come only from the sources below, and say so when they don&apos;t cover a
              question.
            </p>
          </div>
        ) : (
          <div className="page-container flex flex-col items-center pt-14 pb-12 text-center md:pt-20 md:pb-16">
            <span className="flex size-12 animate-rise items-center justify-center rounded-2xl bg-lime text-canopy-950 shadow-glow">
              <MessageSquareText aria-hidden="true" className="size-5" />
            </span>
            <h1 className="mt-6 animate-rise font-display text-display-lg font-semibold text-balance md:text-display-xl">
              Ask the record.
            </h1>
            <p className="mt-6 max-w-2xl text-lede text-mint">
              Questions about projects, trees and the climate behind them, answered from
              E-GOX&apos;s records, its own guides and a short list of reviewed publications. Every
              answer shows its sources, and says so when they don&apos;t cover a question.
            </p>
          </div>
        )}
        <div className="border-t border-white/[0.08]">
          <dl
            className={cn(
              started
                ? "page-container hidden grid-cols-2 gap-y-4 py-4 md:grid md:grid-cols-[repeat(4,auto)_1fr] md:items-center md:gap-x-10"
                : "page-container grid grid-cols-2 gap-y-4 py-6 md:flex md:flex-wrap md:items-center md:justify-center md:gap-x-10",
            )}
          >
            {strip.map(({ icon: Icon, value, label }) => (
              <div key={label} className="flex items-center gap-3">
                <Icon aria-hidden="true" className="size-4 text-lime" />
                <dt className="sr-only">{label}</dt>
                <dd className="text-sm text-mint">
                  <span className="font-display text-lg font-semibold text-white">{value}</span>{" "}
                  {label}
                </dd>
              </div>
            ))}
            <div
              className={cn(
                "col-span-2 text-xs text-mint-muted md:col-span-1",
                started ? "md:text-right" : "md:w-full md:text-center",
              )}
            >
              <dt className="sr-only">How answers are written</dt>
              <dd>
                {info.provider
                  ? `${sourceTotal} sources, answers written by ${info.provider.name} (${info.provider.model})`
                  : `${sourceTotal} sources. AI writing is off, so you'll see matching passages`}
              </dd>
            </div>
          </dl>
        </div>
      </header>

      {!started && (
        <section aria-label="Ask a question" className="bg-cloud pt-12 pb-20 md:pt-16 md:pb-28">
          <div className="page-container">
            <div className="mx-auto max-w-3xl animate-rise [animation-delay:120ms]">
              <Composer id="question" tone="light" busy={busy} onAsk={submit} ref={composerRef} />
            </div>
            <nav
              aria-label="Example questions"
              className="mx-auto mt-14 max-w-5xl animate-rise [animation-delay:200ms]"
            >
              <p className="text-center text-sm font-semibold text-ink">Questions it can answer</p>
              <div className="mt-6 grid grid-cols-1 gap-5 md:grid-cols-2">
                {EXAMPLE_GROUPS.map((group) => (
                  <section
                    key={group.title}
                    aria-labelledby={`examples-${group.title}`}
                    className="rounded-card border border-line bg-white p-5 shadow-soft sm:p-6"
                  >
                    <h2
                      id={`examples-${group.title}`}
                      className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 border-b border-line pb-3"
                    >
                      <span className="font-display text-lg font-semibold text-ink">
                        {group.title}
                      </span>
                      <span className="text-xs text-ink-muted">{group.hint}</span>
                    </h2>
                    <ul className="mt-2">
                      {group.questions.map((q) => (
                        <li key={q}>
                          <button
                            type="button"
                            onClick={() => submit(q)}
                            className="group flex min-h-12 w-full items-center justify-between gap-4 rounded-xl px-3 py-2.5 text-left text-[0.9375rem] text-ink transition-colors outline-none hover:bg-cloud focus-visible:ring-2 focus-visible:ring-canopy-600"
                          >
                            <span className="transition-transform duration-300 ease-[var(--ease-out-soft)] motion-safe:group-hover:translate-x-1">
                              {q}
                            </span>
                            <ArrowRight
                              aria-hidden="true"
                              className="size-4 shrink-0 text-ink-muted transition-[color,transform] duration-200 group-hover:text-canopy-600 motion-safe:group-hover:translate-x-0.5"
                            />
                          </button>
                        </li>
                      ))}
                    </ul>
                  </section>
                ))}
              </div>
            </nav>
          </div>
        </section>
      )}

      <p role="status" aria-live="polite" className="sr-only">
        {announcement}
      </p>

      {started && (
        <section
          aria-label="Questions and answers"
          className="min-h-[calc(100dvh-4.5rem)] bg-cloud pt-6 pb-10 [overflow-anchor:none] md:pt-10"
        >
          <div className="page-container">
            <ol className="space-y-5 md:space-y-6">
              {entries.map((entry) => (
                <li key={entry.id} id={entry.id} className="scroll-mt-24 motion-safe:animate-rise">
                  <article
                    aria-labelledby={`${entry.id}-question`}
                    className="rounded-[1.75rem] border border-line bg-white px-5 py-6 shadow-soft sm:px-8 sm:py-8 lg:px-10"
                  >
                    <h2
                      id={`${entry.id}-question`}
                      className="max-w-4xl font-display text-[1.625rem] leading-tight font-semibold text-balance text-ink md:text-[2rem]"
                    >
                      {entry.question}
                    </h2>
                    <div className="mt-5 border-t border-line pt-6">
                      {entry.status === "pending" && <PendingAnswer sourceTotal={sourceTotal} />}
                      {entry.status === "error" && (
                        <div
                          role="alert"
                          className="flex flex-col gap-4 rounded-2xl border border-status-paused/25 bg-status-paused-soft px-5 py-4 sm:flex-row sm:items-center"
                        >
                          <CircleAlert
                            aria-hidden="true"
                            className="size-5 shrink-0 text-status-paused"
                          />
                          <div className="flex-1">
                            <p className="font-semibold text-ink">No answer this time</p>
                            <p className="mt-0.5 text-[0.9375rem] text-ink-soft">{entry.error}</p>
                          </div>
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            onClick={() => retry(entry)}
                            disabled={busy}
                            className="self-start sm:self-center"
                          >
                            <RotateCcw aria-hidden="true" />
                            Try again
                          </Button>
                        </div>
                      )}
                      {entry.answer?.state === "generated" && (
                        <GeneratedAnswer answer={entry.answer} entry={entry.id} />
                      )}
                      {entry.answer?.state === "passages" && (
                        <PassagesAnswer answer={entry.answer} entry={entry.id} />
                      )}
                      {entry.answer?.state === "no_answer" && (
                        <NoAnswer
                          answer={entry.answer}
                          suggestions={EXAMPLE_QUESTIONS}
                          onAsk={submit}
                        />
                      )}
                    </div>
                  </article>
                </li>
              ))}
            </ol>
          </div>
          <div className="sticky bottom-0 z-10 mt-8 bg-gradient-to-t from-cloud via-cloud to-cloud/0 pt-8 pb-5">
            <div className="page-container">
              <div className="mx-auto max-w-3xl">
                <Composer
                  id="follow-up"
                  tone="light"
                  busy={busy}
                  onAsk={submit}
                  ref={composerRef}
                />
              </div>
            </div>
          </div>
        </section>
      )}
    </>
  );
}
