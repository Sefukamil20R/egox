"use client";

import { AlertCircle, CheckCircle2, LockKeyhole } from "lucide-react";
import { useActionState, useEffect, useRef } from "react";
import { PasswordField, SubmitButton } from "@/components/admin/form";
import { type LoginState, signInAction } from "./actions";

const INITIAL: LoginState = { error: null, nonce: 0 };

export function LoginForm({ signedOut }: { signedOut: boolean }) {
  const [state, action] = useActionState(signInAction, INITIAL);
  const alertRef = useRef<HTMLParagraphElement>(null);
  useEffect(() => {
    if (state.error) alertRef.current?.focus();
  }, [state]);

  return (
    <form key={state.nonce} action={action} className="flex flex-col gap-5" aria-label="Sign in">
      {state.error ? (
        <p
          ref={alertRef}
          tabIndex={-1}
          role="alert"
          className="flex items-start gap-2.5 rounded-xl bg-status-lost-soft px-4 py-3 text-sm text-status-lost focus:outline-none"
        >
          <AlertCircle aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
          {state.error}
        </p>
      ) : signedOut ? (
        <p
          role="status"
          className="flex items-start gap-2.5 rounded-xl bg-status-active-soft px-4 py-3 text-sm text-status-active"
        >
          <CheckCircle2 aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
          You have signed out.
        </p>
      ) : null}
      <PasswordField
        name="passcode"
        label="Passcode"
        maxLength={200}
        hint="Sessions last eight hours. Sign out on shared computers."
      />
      <SubmitButton pendingLabel="Signing in">
        <LockKeyhole aria-hidden="true" />
        Sign in
      </SubmitButton>
    </form>
  );
}
