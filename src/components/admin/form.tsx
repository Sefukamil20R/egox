"use client";
/**
 * Form building blocks for the management dashboard. Native controls (they
 * work with the keyboard, screen readers, autofill and form reset), styled to
 * the E-GOX identity. Every field has a visible label; hints and errors are
 * linked with aria-describedby and errors set aria-invalid.
 */
import { AlertCircle, CheckCircle2, Eye, EyeOff, LoaderCircle } from "lucide-react";
import { type ReactNode, useActionState, useEffect, useId, useRef, useState } from "react";
import { useFormStatus } from "react-dom";
import type { AdminFormState } from "@/app/admin/form-state";
import { IDLE_FORM } from "@/app/admin/form-state";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectSeparator,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { cn } from "@/lib/utils";
import { inputVariants } from "@/components/ui/input";

/** Form fields share the input primitive, in its squarer form shape. */
const control = inputVariants({ shape: "field" });

type FieldProps = {
  name: string;
  label: string;
  hint?: string;
  error?: string;
  required?: boolean;
  className?: string;
};

function useFieldIds(name: string, hint?: string, error?: string) {
  const id = `${useId()}-${name}`;
  const hintId = hint ? `${id}-hint` : undefined;
  const errorId = error ? `${id}-error` : undefined;
  return {
    id,
    hintId,
    errorId,
    describedBy: [errorId, hintId].filter(Boolean).join(" ") || undefined,
  };
}

function FieldShell({
  id,
  label,
  hint,
  hintId,
  error,
  errorId,
  required,
  className,
  children,
}: Omit<FieldProps, "name"> & {
  id: string;
  hintId?: string;
  errorId?: string;
  children: ReactNode;
}) {
  return (
    <div className={cn("flex flex-col gap-1.5", className)}>
      <label htmlFor={id} className="text-sm font-semibold text-ink">
        {label}
        {required ? null : <span className="ml-1.5 font-normal text-ink-muted">optional</span>}
      </label>
      {children}
      {error ? (
        <p id={errorId} className="flex items-start gap-1.5 text-sm text-status-lost">
          <AlertCircle aria-hidden="true" className="mt-0.5 size-3.5 shrink-0" />
          {error}
        </p>
      ) : null}
      {hint ? (
        <p id={hintId} className="text-[0.8125rem] leading-snug text-ink-muted">
          {hint}
        </p>
      ) : null}
    </div>
  );
}

export function TextField({
  name,
  label,
  hint,
  error,
  required = true,
  className,
  defaultValue,
  type = "text",
  ...input
}: FieldProps & {
  defaultValue?: string | number | null;
  type?: "text" | "date" | "password";
  inputMode?: "decimal" | "text";
  maxLength?: number;
  max?: string;
  min?: string;
  autoComplete?: string;
  placeholder?: string;
}) {
  const ids = useFieldIds(name, hint, error);
  return (
    <FieldShell {...{ label, hint, error, required, className }} {...ids}>
      <input
        id={ids.id}
        name={name}
        type={type}
        required={required}
        defaultValue={defaultValue ?? ""}
        aria-invalid={error ? true : undefined}
        aria-describedby={ids.describedBy}
        className={cn(control, type === "date" && "tabular-nums")}
        {...input}
      />
    </FieldShell>
  );
}

/** A secret field with a button that shows or hides what was typed. */
export function PasswordField({
  name,
  label,
  hint,
  error,
  className,
  autoComplete = "current-password",
  maxLength,
}: Omit<FieldProps, "required"> & { autoComplete?: string; maxLength?: number }) {
  const ids = useFieldIds(name, hint, error);
  const [visible, setVisible] = useState(false);
  return (
    <FieldShell {...{ label, hint, error, className }} required {...ids}>
      <div className="relative">
        <input
          id={ids.id}
          name={name}
          type={visible ? "text" : "password"}
          required
          autoComplete={autoComplete}
          autoCapitalize="none"
          autoCorrect="off"
          spellCheck={false}
          maxLength={maxLength}
          aria-invalid={error ? true : undefined}
          aria-describedby={ids.describedBy}
          className={cn(control, "pr-12")}
        />
        <button
          type="button"
          onClick={() => setVisible((v) => !v)}
          aria-label={visible ? "Hide passcode" : "Show passcode"}
          aria-pressed={visible}
          aria-controls={ids.id}
          className="absolute top-1/2 right-1.5 flex size-9 -translate-y-1/2 items-center justify-center rounded-lg text-ink-muted transition-colors hover:bg-cloud hover:text-ink focus-visible:ring-2 focus-visible:ring-canopy-600 focus-visible:outline-none"
        >
          {visible ? (
            <EyeOff aria-hidden="true" className="size-4.5" />
          ) : (
            <Eye aria-hidden="true" className="size-4.5" />
          )}
        </button>
      </div>
    </FieldShell>
  );
}

export function TextAreaField({
  name,
  label,
  hint,
  error,
  required = true,
  className,
  defaultValue,
  rows = 4,
  maxLength,
  placeholder,
}: FieldProps & {
  defaultValue?: string | null;
  rows?: number;
  maxLength?: number;
  placeholder?: string;
}) {
  const ids = useFieldIds(name, hint, error);
  return (
    <FieldShell {...{ label, hint, error, required, className }} {...ids}>
      <textarea
        id={ids.id}
        name={name}
        rows={rows}
        required={required}
        maxLength={maxLength}
        placeholder={placeholder}
        defaultValue={defaultValue ?? ""}
        aria-invalid={error ? true : undefined}
        aria-describedby={ids.describedBy}
        className={cn(control, "h-auto resize-y py-2.5 leading-relaxed")}
      />
    </FieldShell>
  );
}

/** Stands for "no value" inside the list; Radix Select items cannot use "". */
const NONE = "__none__";

export function SelectField({
  name,
  label,
  hint,
  error,
  required = true,
  className,
  defaultValue,
  options,
  placeholder,
  emptyLabel,
}: FieldProps & {
  defaultValue?: string | null;
  options: readonly { value: string; label: string; description?: string }[];
  placeholder?: string;
  /** For optional fields: a first option that clears the value, e.g. "Not part of a project". */
  emptyLabel?: string;
}) {
  const ids = useFieldIds(name, hint, error);
  const initial = defaultValue ? defaultValue : emptyLabel ? NONE : "";
  const [value, setValue] = useState(initial);
  return (
    <FieldShell {...{ label, hint, error, required, className }} {...ids}>
      <input type="hidden" name={name} value={value === NONE ? "" : value} />
      <Select value={value || undefined} onValueChange={setValue}>
        <SelectTrigger
          id={ids.id}
          aria-invalid={error ? true : undefined}
          aria-describedby={ids.describedBy}
        >
          <SelectValue placeholder={placeholder ?? "Choose"} />
        </SelectTrigger>
        <SelectContent>
          {emptyLabel ? (
            <>
              <SelectItem value={NONE}>{emptyLabel}</SelectItem>
              <SelectSeparator />
            </>
          ) : null}
          {options.map((option) => (
            <SelectItem key={option.value} value={option.value} description={option.description}>
              {option.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </FieldShell>
  );
}

export function SubmitButton({
  children,
  pendingLabel,
  variant = "default",
}: {
  children: ReactNode;
  pendingLabel: string;
  variant?: "default" | "outline";
}) {
  const { pending } = useFormStatus();
  return (
    <Button type="submit" variant={variant} disabled={pending} aria-disabled={pending}>
      {pending ? (
        <>
          <LoaderCircle aria-hidden="true" className="animate-spin motion-reduce:animate-none" />
          {pendingLabel}
        </>
      ) : (
        children
      )}
    </Button>
  );
}

/**
 * The outcome of the last submission. It takes focus when it appears, so
 * keyboard and screen-reader users hear the result after the form remounts.
 */
export function FormResult({ state }: { state: AdminFormState }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (state.status !== "idle") ref.current?.focus();
  }, [state.nonce, state.status]);
  if (state.status === "idle") return null;
  const ok = state.status === "ok";
  return (
    <div
      ref={ref}
      tabIndex={-1}
      role={ok ? "status" : "alert"}
      className={cn(
        "flex animate-fade-in items-start gap-2.5 rounded-xl px-4 py-3 text-sm leading-relaxed focus:outline-none motion-reduce:animate-none",
        ok ? "bg-status-active-soft text-status-active" : "bg-status-lost-soft text-status-lost",
      )}
    >
      {ok ? (
        <CheckCircle2 aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
      ) : (
        <AlertCircle aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
      )}
      <p>
        {state.message}
        {state.status === "error" && state.stale ? (
          <>
            {" "}
            <a href="" className="font-semibold underline underline-offset-2">
              Reload the latest version
            </a>
          </>
        ) : null}
      </p>
    </div>
  );
}

export type BoundAction = (state: AdminFormState, data: FormData) => Promise<AdminFormState>;

/**
 * A dashboard form: runs the server action, remounts after each response with
 * the right defaults, and renders fields through `children(state, value, error)`.
 */
export function AdminForm({
  action,
  children,
  className,
  label,
}: {
  action: BoundAction;
  label: string;
  className?: string;
  children: (form: {
    state: AdminFormState;
    /** The submitted value after an error, otherwise the record's value. */
    value: <T extends string | number | null | undefined>(name: string, fallback: T) => T | string;
    error: (name: string) => string | undefined;
  }) => ReactNode;
}) {
  const [state, formAction] = useActionState(action, IDLE_FORM);
  const value = <T extends string | number | null | undefined>(name: string, fallback: T) =>
    state.status === "error" && name in state.values ? (state.values[name] ?? "") : fallback;
  const error = (name: string) => (state.status === "error" ? state.errors[name] : undefined);
  return (
    <form
      key={state.nonce}
      action={formAction}
      aria-label={label}
      noValidate
      className={cn("@container flex flex-col gap-5", className)}
    >
      {children({ state, value, error })}
    </form>
  );
}

/** On a new record: keep it off the public site until it is published. */
export function DraftCheckbox({ defaultChecked = false }: { defaultChecked?: boolean }) {
  return (
    <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-line bg-cloud/60 px-4 py-3.5 transition-colors hover:border-line-strong has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-canopy-600">
      <input
        type="checkbox"
        name="draft"
        defaultChecked={defaultChecked}
        className="mt-0.5 size-4 shrink-0 accent-canopy-700"
      />
      <span>
        <span className="block text-[0.9375rem] font-semibold text-ink">Keep as a draft</span>
        <span className="block text-sm text-ink-muted">
          Only the dashboard shows it until you publish it. Nothing appears on the public site, the
          map or in the assistant.
        </span>
      </span>
    </label>
  );
}
