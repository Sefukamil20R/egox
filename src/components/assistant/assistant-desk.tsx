"use client";

import { BookOpenText, CircleAlert, FileText, FolderTree, RotateCcw, Sprout } from "lucide-react";
import { useEffect, useRef } from "react";
import type { AssistantInfo } from "@/domain/assistant";
import { GeneratedAnswer, NoAnswer, PassagesAnswer } from "./answer-views";
import { Composer } from "./composer";
import { EXAMPLE_QUESTIONS, takeHandover, useAssistantThread } from "./thread";

/**
 * The assistant page's interactive part. The conversation lives only in this
 * component's state: it is not saved anywhere and disappears on reload.
 */
export function AssistantDesk({ info }: { info: AssistantInfo }) {
  const { entries, setEntries, busy, announcement, submit, retry } = useAssistantThread();
  const composerRef = useRef<HTMLTextAreaElement>(null);
  const started = entries.length > 0;

  // A conversation continued from the floating panel, if any (read once, then cleared).
  useEffect(() => {
    const handed = takeHandover();
    if (handed.length > 0) setEntries(handed);
  }, [setEntries]);

  const lastId = entries.at(-1)?.id;
  const lastStatus = entries.at(-1)?.status;

  // Bring the newest question to the top when it is asked and again when its
  // answer arrives: the hero shrinks on the first question, and the answer
  // changes the page height, so one scroll is not enough.
  useEffect(() => {
    if (!lastId) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    document
      .getElementById(lastId)
      ?.scrollIntoView({ block: "start", behavior: reduce ? "auto" : "smooth" });
  }, [lastId, lastStatus]);

  const notice = info.provider
    ? "Questions are sent to Google's Gemini API to write answers. On the free tier, Google may use them to improve its products, so please don't include personal details. Nothing is saved on E-GOX."
    : "Questions are matched against E-GOX's own sources and aren't sent to any AI service. Nothing is saved.";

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
        <div className="page-container flex flex-col items-center pt-16 pb-14 text-center md:pt-24 md:pb-20">
          <p className="eyebrow text-lime">Climate assistant</p>
          <h1 className="mt-6 animate-rise font-display text-display-lg font-semibold text-balance md:text-display-xl">
            <span className="block">Ask the record.</span>
            <span className="block text-lime">Every answer shows its sources.</span>
          </h1>
          <p className="mt-7 max-w-2xl text-lede text-mint">
            Answers come only from E-GOX&apos;s live project and tree records, its own guides and a
            short list of reviewed publications. When they don&apos;t cover a question, the
            assistant says so.
          </p>
          {!started && (
            <div className="mt-10 w-full max-w-2xl animate-rise text-left [animation-delay:120ms]">
              <Composer
                id="question"
                tone="dark"
                busy={busy}
                onAsk={submit}
                notice={notice}
                ref={composerRef}
              />
              <ul
                className="mt-6 flex flex-wrap justify-center gap-2"
                aria-label="Example questions"
              >
                {EXAMPLE_QUESTIONS.map((q) => (
                  <li key={q}>
                    <button
                      type="button"
                      onClick={() => submit(q)}
                      className="rounded-full border border-white/10 bg-white/[0.04] px-3.5 py-1.5 text-sm text-mint transition-colors hover:border-white/30 hover:text-white"
                    >
                      {q}
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
        <div className="border-t border-white/[0.08]">
          <dl className="page-container grid grid-cols-2 gap-y-5 py-6 md:grid-cols-[repeat(4,auto)_1fr] md:items-center md:gap-x-10">
            {strip.map(({ icon: Icon, value, label }) => (
              <div key={label} className="flex items-center gap-3">
                <Icon aria-hidden="true" className="size-4 text-lime" />
                <dt className="sr-only">{label}</dt>
                <dd className="text-sm text-mint">
                  <span className="font-display text-xl font-semibold text-white">{value}</span>{" "}
                  {label}
                </dd>
              </div>
            ))}
            <div className="col-span-2 text-xs text-mint-muted md:col-span-1 md:text-right">
              <dt className="sr-only">How answers are written</dt>
              <dd>
                {info.provider
                  ? `${sourceTotal} sources · answers written by ${info.provider.name} (${info.provider.model})`
                  : `${sourceTotal} sources · AI writing is off, so you'll see matching passages`}
              </dd>
            </div>
          </dl>
        </div>
      </header>

      <p role="status" aria-live="polite" className="sr-only">
        {announcement}
      </p>

      {started && (
        <section
          aria-label="Questions and answers"
          className="min-h-[calc(100dvh-4.5rem)] bg-white pt-12 pb-10 [overflow-anchor:none] md:pt-16"
        >
          <div className="page-container">
            <ol className="space-y-14 md:space-y-20">
              {entries.map((entry, i) => (
                <li key={entry.id} id={entry.id} className="scroll-mt-24">
                  <article aria-labelledby={`${entry.id}-question`}>
                    <p className="font-mono text-xs text-ink-muted">
                      Question {String(i + 1).padStart(2, "0")}
                    </p>
                    <h2
                      id={`${entry.id}-question`}
                      className="mt-2 max-w-4xl font-display text-[1.625rem] leading-tight font-semibold text-balance text-ink md:text-[2rem]"
                    >
                      {entry.question}
                    </h2>
                    <div className="mt-6 border-t border-line pt-6">
                      {entry.status === "pending" && (
                        <div className="flex items-center gap-3 text-sm text-ink-soft">
                          <span className="relative h-1 w-24 overflow-hidden rounded-full bg-cloud-strong">
                            <span className="absolute inset-y-0 left-0 w-1/3 animate-sweep rounded-full bg-canopy-600 motion-reduce:animate-none" />
                          </span>
                          Checking {sourceTotal} sources…
                        </div>
                      )}
                      {entry.status === "error" && (
                        <div className="flex flex-wrap items-center gap-4 rounded-2xl bg-status-paused-soft px-5 py-4 text-sm text-ink">
                          <CircleAlert aria-hidden="true" className="size-5 text-status-paused" />
                          <p className="flex-1">{entry.error}</p>
                          <button
                            type="button"
                            onClick={() => retry(entry)}
                            disabled={busy}
                            className="inline-flex h-9 items-center gap-2 rounded-full bg-white px-4 font-semibold ring-1 ring-line-strong hover:ring-ink disabled:opacity-50"
                          >
                            <RotateCcw aria-hidden="true" className="size-4" />
                            Try again
                          </button>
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
          <div className="sticky bottom-0 z-10 mt-12 bg-gradient-to-t from-white via-white to-white/0 pt-8 pb-5">
            <div className="page-container">
              <div className="mx-auto max-w-3xl">
                <Composer
                  id="follow-up"
                  tone="light"
                  busy={busy}
                  onAsk={submit}
                  notice={notice}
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
