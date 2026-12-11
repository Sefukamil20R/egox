"use client";

import { ArrowUp, LoaderCircle } from "lucide-react";
import { forwardRef, useState } from "react";
import { QUESTION_MAX_LENGTH } from "@/domain/assistant";
import { cn } from "@/lib/utils";

type Props = {
  tone: "dark" | "light";
  busy: boolean;
  onAsk: (question: string) => void;
  /** Explains where questions go; linked to the input with aria-describedby. */
  /** Optional line under the box; the length counter shows here when needed. */
  notice?: string;
  id: string;
  /** Smaller, flatter box for the floating panel. */
  compact?: boolean;
};

/** The question box: Enter asks, Shift+Enter adds a line. */
export const Composer = forwardRef<HTMLTextAreaElement, Props>(function Composer(
  { tone, busy, onAsk, notice, id, compact },
  ref,
) {
  const [value, setValue] = useState("");
  const trimmed = value.trim();
  const tooLong = value.length > QUESTION_MAX_LENGTH;
  const submit = () => {
    if (!trimmed || busy || tooLong) return;
    onAsk(trimmed);
    setValue("");
  };
  const dark = tone === "dark";

  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        submit();
      }}
      className="w-full"
    >
      <div
        className={cn(
          "flex items-end gap-2 border transition-[border-color,box-shadow] focus-within:shadow-[0_0_0_4px_var(--focus-glow)]",
          compact ? "rounded-[1.375rem] p-1.5 pl-4" : "rounded-[1.75rem] p-2 pl-5",
          dark
            ? "border-white/15 bg-white/[0.06] [--focus-glow:rgb(183_243_107/0.18)] focus-within:border-lime/60"
            : "border-line-strong bg-white [--focus-glow:var(--color-lime-soft)] focus-within:border-canopy-600",
          !dark && !compact && "shadow-float",
        )}
      >
        <label htmlFor={id} className="sr-only">
          Your question
        </label>
        <textarea
          ref={ref}
          id={id}
          name="question"
          rows={1}
          value={value}
          onChange={(event) => setValue(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === "Enter" && !event.shiftKey && !event.nativeEvent.isComposing) {
              event.preventDefault();
              submit();
            }
          }}
          aria-describedby={
            [notice ? `${id}-notice` : "", tooLong ? `${id}-length` : ""]
              .filter(Boolean)
              .join(" ") || undefined
          }
          aria-invalid={tooLong || undefined}
          placeholder={
            compact
              ? "Ask a quick question"
              : "Ask about a project, a tree, or the climate behind them"
          }
          className={cn(
            "field-sizing-content flex-1 resize-none bg-transparent leading-6 outline-none",
            compact
              ? "max-h-28 min-h-10 py-2 text-[0.9375rem]"
              : "max-h-40 min-h-11 py-2.5 text-[1rem]",
            dark ? "text-white placeholder:text-mint-muted" : "text-ink placeholder:text-ink-muted",
          )}
        />
        <button
          type="submit"
          disabled={!trimmed || busy || tooLong}
          className={cn(
            "flex shrink-0 items-center justify-center rounded-full transition-colors disabled:cursor-not-allowed disabled:opacity-40",
            compact ? "size-10" : "size-11",
            dark
              ? "bg-lime text-canopy-950 hover:bg-white"
              : "bg-canopy-900 text-white hover:bg-canopy-700",
          )}
        >
          {busy ? (
            <LoaderCircle
              aria-hidden="true"
              className="size-5 animate-spin motion-reduce:animate-none"
            />
          ) : (
            <ArrowUp aria-hidden="true" className="size-5" />
          )}
          <span className="sr-only">{busy ? "Answering" : "Ask"}</span>
        </button>
      </div>
      <div
        className={cn(
          "mt-3 flex flex-wrap justify-between gap-x-6 gap-y-1 px-2 text-xs",
          dark ? "text-mint-muted" : "text-ink-muted",
        )}
      >
        {notice && <p id={`${id}-notice`}>{notice}</p>}
        {value.length > QUESTION_MAX_LENGTH - 100 && (
          <p
            id={`${id}-length`}
            className={cn(tooLong && (dark ? "text-status-paused-bright" : "text-status-lost"))}
          >
            {value.length} / {QUESTION_MAX_LENGTH}
          </p>
        )}
      </div>
    </form>
  );
});
