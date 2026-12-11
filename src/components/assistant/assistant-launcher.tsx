"use client";

import { useDockVisible } from "@/lib/use-dock-visible";
import { ArrowRight, ArrowUpRight, CircleAlert, RotateCcw, X } from "lucide-react";
import type { Route } from "next";
import { usePathname, useRouter } from "next/navigation";
import { Dialog } from "radix-ui";
import { useEffect, useRef, useState } from "react";
import { LogoMark } from "@/components/brand/logo";
import { Button } from "@/components/ui/button";
import { GeneratedAnswer, NoAnswer, PassagesAnswer, PendingAnswer } from "./answer-views";
import { Composer } from "./composer";
import { EXAMPLE_QUESTIONS, saveHandover, useAssistantThread } from "./thread";

const SUGGESTIONS = EXAMPLE_QUESTIONS.slice(0, 3);
const FULL_PAGE = "/assistant" as Route;

/**
 * Pages where the launcher stays out of the way: the full assistant itself,
 * the full-height map (its attribution sits bottom-right) and the print tag.
 * It is also hidden whenever the page is printed.
 */
export function isLauncherHidden(pathname: string): boolean {
  return (
    pathname === "/assistant" ||
    pathname.startsWith("/assistant/") ||
    pathname === "/map" ||
    /^\/trees\/[^/]+\/tag\/?$/.test(pathname)
  );
}

type ProviderInfo = { name: string; model: string } | null;

/**
 * A quiet launcher fixed bottom-right that opens a compact panel onto the same
 * assistant as /assistant: same endpoint, same answer components and states.
 * The conversation lives in this component (it survives page changes within
 * the site) and is handed to the full page only through sessionStorage.
 */
export function AssistantLauncher() {
  const pathname = usePathname();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const docked = useDockVisible();
  const [provider, setProvider] = useState<ProviderInfo | undefined>(undefined);
  const { entries, busy, announcement, submit, retry } = useAssistantThread();
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const bodyRef = useRef<HTMLDivElement>(null);
  const lastId = entries.at(-1)?.id;
  const lastStatus = entries.at(-1)?.status;

  // Close the panel when the visitor follows a link to another page
  // (state adjusted during render, as React recommends, not in an effect).
  const [openedOn, setOpenedOn] = useState(pathname);
  if (openedOn !== pathname) {
    setOpenedOn(pathname);
    if (open) setOpen(false);
  }

  // Learn once, on first open, whether questions go to an AI provider.
  useEffect(() => {
    if (!open || provider !== undefined) return;
    fetch("/api/assistant")
      .then((r) => (r.ok ? r.json() : null))
      .then((data: { provider: ProviderInfo } | null) => setProvider(data?.provider ?? null))
      .catch(() => setProvider(null));
  }, [open, provider]);

  // Keep the newest question in view inside the panel.
  useEffect(() => {
    if (!open || !lastId) return;
    const body = bodyRef.current;
    const target = document.getElementById(`panel-${lastId}`);
    if (body && target) {
      const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      body.scrollTo({ top: target.offsetTop - 16, behavior: reduce ? "auto" : "smooth" });
    }
  }, [open, lastId, lastStatus]);

  if (isLauncherHidden(pathname)) return null;

  const continueInFull = () => {
    saveHandover(entries);
    setOpen(false);
    router.push(FULL_PAGE);
  };

  const notice =
    provider === undefined
      ? "Nothing you ask is saved on E-GOX."
      : provider
        ? "Questions are sent to Google's Gemini API to write answers; on the free tier Google may use them to improve its products. Please don't include personal details."
        : "Questions are matched against E-GOX's own sources and aren't sent to any AI service. Nothing is saved.";

  return (
    <Dialog.Root open={open} onOpenChange={setOpen}>
      <Dialog.Trigger
        data-docked={docked ? "shown" : "hidden"}
        className="group fixed right-4 bottom-[max(1rem,env(safe-area-inset-bottom))] z-40 flex h-12 items-center gap-2.5 rounded-full bg-canopy-950 pr-2 pl-2 text-sm font-semibold text-white shadow-float ring-1 ring-white/10 transition-[transform,background-color] duration-200 outline-none hover:bg-canopy-900 focus-visible:ring-2 focus-visible:ring-lime focus-visible:ring-offset-2 focus-visible:ring-offset-white data-[state=open]:hidden motion-safe:animate-[rise_0.7s_var(--ease-out-soft)_0.6s_backwards] motion-safe:hover:-translate-y-0.5 max-sm:transition-[translate,opacity,background-color] max-sm:duration-300 max-sm:data-[docked=hidden]:pointer-events-none max-sm:data-[docked=hidden]:translate-y-24 max-sm:data-[docked=hidden]:opacity-0 max-sm:data-[docked=hidden]:focus-visible:pointer-events-auto max-sm:data-[docked=hidden]:focus-visible:translate-y-0 max-sm:data-[docked=hidden]:focus-visible:opacity-100 sm:pr-5 md:right-6 md:bottom-6 print:hidden"
      >
        <LogoMark tone="dark" className="size-8" />
        <span className="sr-only sm:not-sr-only">Ask the record</span>
        <span className="sr-only"> (opens the climate assistant)</span>
      </Dialog.Trigger>

      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-40 bg-canopy-950/45 motion-safe:animate-fade-in sm:hidden print:hidden" />
        <Dialog.Content
          aria-describedby="assistant-panel-intro"
          onOpenAutoFocus={(event) => {
            event.preventDefault();
            inputRef.current?.focus();
          }}
          className="fixed inset-x-0 bottom-0 z-50 flex max-h-[88dvh] flex-col overflow-hidden rounded-t-[1.75rem] bg-white shadow-float outline-none motion-safe:animate-sheet-in sm:inset-x-auto sm:right-6 sm:bottom-6 sm:max-h-[min(42rem,calc(100dvh-6.5rem))] sm:w-[25rem] sm:rounded-[1.75rem] sm:border sm:border-line sm:motion-safe:animate-panel-in print:hidden"
        >
          <header className="on-dark relative canopy-backdrop px-5 pt-5 pb-4 text-white">
            <span
              aria-hidden="true"
              className="mx-auto mb-3 block h-1 w-10 rounded-full bg-white/20 sm:hidden"
            />
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-sm font-medium text-lime">Climate assistant</p>
                <Dialog.Title className="mt-2 font-display text-xl font-semibold">
                  Ask the record.
                </Dialog.Title>
              </div>
              <Dialog.Close className="-mt-1 -mr-1 flex size-9 items-center justify-center rounded-full text-mint transition-colors hover:bg-white/10 hover:text-white focus-visible:ring-2 focus-visible:ring-lime focus-visible:outline-none">
                <X aria-hidden="true" className="size-5" />
                <span className="sr-only">Close the assistant</span>
              </Dialog.Close>
            </div>
            <Dialog.Description
              id="assistant-panel-intro"
              className={
                entries.length > 0 ? "sr-only" : "mt-2 text-[0.875rem] leading-relaxed text-mint"
              }
            >
              Quick answers from E-GOX&apos;s project and tree records and a few reviewed
              publications, with every source shown.
            </Dialog.Description>
          </header>

          <div
            ref={bodyRef}
            className="relative min-h-0 flex-1 overflow-y-auto overscroll-contain px-5 py-5"
          >
            {entries.length === 0 ? (
              <div>
                <p className="text-sm font-semibold text-ink">Try asking</p>
                <ul className="mt-3 space-y-2">
                  {SUGGESTIONS.map((q) => (
                    <li key={q}>
                      <button
                        type="button"
                        onClick={() => submit(q)}
                        className="group/q flex w-full items-center justify-between gap-3 rounded-2xl border border-line bg-white px-4 py-3 text-left text-[0.9375rem] text-ink transition-colors hover:border-canopy-600 focus-visible:ring-2 focus-visible:ring-canopy-600 focus-visible:outline-none"
                      >
                        {q}
                        <ArrowRight
                          aria-hidden="true"
                          className="size-4 shrink-0 text-ink-muted transition-transform group-hover/q:text-canopy-600 motion-safe:group-hover/q:translate-x-0.5"
                        />
                      </button>
                    </li>
                  ))}
                </ul>
              </div>
            ) : (
              <ol className="space-y-8" aria-label="Questions and answers">
                {entries.map((entry) => (
                  <li key={entry.id} id={`panel-${entry.id}`}>
                    <article aria-labelledby={`panel-${entry.id}-q`}>
                      <h3
                        id={`panel-${entry.id}-q`}
                        className="font-display text-lg leading-snug font-semibold text-ink"
                      >
                        {entry.question}
                      </h3>
                      <div className="mt-3">
                        {entry.status === "pending" && <PendingAnswer compact />}
                        {entry.status === "error" && (
                          <div
                            role="alert"
                            className="rounded-2xl border border-status-paused/25 bg-status-paused-soft px-4 py-3 text-sm text-ink"
                          >
                            <p className="flex gap-2">
                              <CircleAlert
                                aria-hidden="true"
                                className="mt-0.5 size-4 shrink-0 text-status-paused"
                              />
                              {entry.error}
                            </p>
                            <Button
                              type="button"
                              variant="outline"
                              size="sm"
                              onClick={() => retry(entry)}
                              disabled={busy}
                              className="mt-3"
                            >
                              <RotateCcw aria-hidden="true" />
                              Try again
                            </Button>
                          </div>
                        )}
                        {entry.answer?.state === "generated" && (
                          <GeneratedAnswer
                            answer={entry.answer}
                            entry={`panel-${entry.id}`}
                            compact
                          />
                        )}
                        {entry.answer?.state === "passages" && (
                          <PassagesAnswer
                            answer={entry.answer}
                            entry={`panel-${entry.id}`}
                            compact
                          />
                        )}
                        {entry.answer?.state === "no_answer" && (
                          <NoAnswer
                            answer={entry.answer}
                            suggestions={SUGGESTIONS}
                            onAsk={submit}
                            compact
                          />
                        )}
                      </div>
                    </article>
                  </li>
                ))}
              </ol>
            )}
          </div>

          <footer className="border-t border-line bg-white px-4 pt-3 pb-[max(1rem,env(safe-area-inset-bottom))]">
            <Composer
              id="panel-question"
              tone="light"
              compact
              busy={busy}
              onAsk={submit}
              notice={notice}
              ref={inputRef}
            />
            <button
              type="button"
              onClick={continueInFull}
              className="mt-3 flex w-full items-center justify-between gap-3 rounded-2xl bg-cloud px-4 py-3 text-left text-sm font-semibold text-ink transition-colors hover:bg-cloud-strong focus-visible:ring-2 focus-visible:ring-canopy-600 focus-visible:outline-none"
            >
              <span>
                Continue in the Climate Assistant
                {entries.some((e) => e.status === "done") && (
                  <span className="block text-xs font-normal text-ink-muted">
                    Your questions come with you, in this tab only.
                  </span>
                )}
              </span>
              <ArrowUpRight aria-hidden="true" className="size-4 shrink-0" />
            </button>
          </footer>
          <p role="status" aria-live="polite" className="sr-only">
            {announcement}
          </p>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
