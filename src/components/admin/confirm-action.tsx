"use client";
/**
 * A destructive action behind a confirmation dialog. The dialog says exactly
 * what will be removed and what is kept; nothing happens until it is
 * confirmed. Errors (for example a stale form) appear inside the dialog.
 */
import { LoaderCircle } from "lucide-react";
import { AlertDialog } from "radix-ui";
import { type ReactNode, useActionState, useState } from "react";
import { useFormStatus } from "react-dom";
import { IDLE_FORM } from "@/app/admin/form-state";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import type { BoundAction } from "./form";

function ConfirmButton({ children }: { children: ReactNode }) {
  const { pending } = useFormStatus();
  return (
    <Button type="submit" variant="destructive" disabled={pending}>
      {pending ? (
        <LoaderCircle aria-hidden="true" className="animate-spin motion-reduce:animate-none" />
      ) : null}
      {children}
    </Button>
  );
}

export function ConfirmAction({
  action,
  trigger,
  triggerStyle = "button",
  title,
  description,
  confirmLabel,
  hidden,
}: {
  action: BoundAction;
  trigger: ReactNode;
  triggerStyle?: "button" | "link";
  title: string;
  description: ReactNode;
  confirmLabel: string;
  /** Extra form values, e.g. the record revision the page was rendered with. */
  hidden?: Record<string, string>;
}) {
  const [open, setOpen] = useState(false);
  const [state, formAction] = useActionState(action, IDLE_FORM);

  // A completed action that stays on this page (e.g. removing a tree from a project) closes the dialog.
  const [handled, setHandled] = useState(state.nonce);
  if (state.nonce !== handled) {
    setHandled(state.nonce);
    if (state.status === "ok") setOpen(false);
  }
  return (
    <AlertDialog.Root open={open} onOpenChange={setOpen}>
      <AlertDialog.Trigger asChild>
        {triggerStyle === "link" ? (
          <button
            type="button"
            className="rounded-md text-sm font-semibold text-status-lost underline-offset-4 hover:underline focus-visible:ring-2 focus-visible:ring-status-lost/40 focus-visible:outline-none"
          >
            {trigger}
          </button>
        ) : (
          <Button
            type="button"
            variant="outline"
            className="border-status-lost/40 text-status-lost hover:border-status-lost"
          >
            {trigger}
          </Button>
        )}
      </AlertDialog.Trigger>
      <AlertDialog.Portal>
        <AlertDialog.Overlay className="fixed inset-0 z-50 bg-canopy-950/50 backdrop-blur-[2px] data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:animate-in data-[state=open]:fade-in-0 motion-reduce:animate-none" />
        <AlertDialog.Content
          className={cn(
            "fixed top-1/2 left-1/2 z-50 w-[calc(100%-2rem)] max-w-md -translate-x-1/2 -translate-y-1/2 rounded-card bg-white p-6 shadow-float sm:p-7",
            "data-[state=closed]:animate-out data-[state=closed]:duration-150 data-[state=closed]:fade-out-0 data-[state=closed]:zoom-out-[0.97] data-[state=open]:animate-in data-[state=open]:duration-300 data-[state=open]:ease-[var(--ease-out-soft)] data-[state=open]:fade-in-0 data-[state=open]:slide-in-from-bottom-2 data-[state=open]:zoom-in-[0.96] motion-reduce:animate-none",
          )}
        >
          <AlertDialog.Title className="font-display text-display-sm font-semibold text-ink">
            {title}
          </AlertDialog.Title>
          <AlertDialog.Description asChild>
            <div className="mt-3 space-y-2 text-[0.9375rem] leading-relaxed text-ink-soft">
              {description}
            </div>
          </AlertDialog.Description>
          <form action={formAction} className="mt-6">
            {Object.entries(hidden ?? {}).map(([name, value]) => (
              <input key={name} type="hidden" name={name} value={value} />
            ))}
            {state.status === "error" ? (
              <p
                role="alert"
                className="mb-4 rounded-xl bg-status-lost-soft px-4 py-3 text-sm text-status-lost"
              >
                {state.message}
              </p>
            ) : null}
            <div className="flex flex-col-reverse gap-2.5 sm:flex-row sm:justify-end">
              <AlertDialog.Cancel asChild>
                <Button type="button" variant="outline">
                  Cancel
                </Button>
              </AlertDialog.Cancel>
              <ConfirmButton>{confirmLabel}</ConfirmButton>
            </div>
          </form>
        </AlertDialog.Content>
      </AlertDialog.Portal>
    </AlertDialog.Root>
  );
}
