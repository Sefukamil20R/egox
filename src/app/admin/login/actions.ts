"use server";
/**
 * Sign-in and sign-out. These are the only admin actions that run without a
 * session; everything else is in `../actions.ts` behind `requireAdmin()`.
 */
import { redirect } from "next/navigation";
import { loginSchema } from "@/domain/admin";
import { LOGIN_PATH, signIn, signOut } from "@/server/admin/session";

export type LoginState = { error: string | null; nonce: number };

export async function signInAction(_previous: LoginState, formData: FormData): Promise<LoginState> {
  const nonce = Date.now();
  const parsed = loginSchema.safeParse({ passcode: formData.get("passcode") });
  if (!parsed.success) return { error: "Enter the passcode.", nonce };

  const result = await signIn(parsed.data.passcode);
  if (result.ok) redirect("/admin");
  switch (result.reason) {
    case "disabled":
      return { error: "Management sign-in is not set up on this server.", nonce };
    case "limited": {
      const minutes = Math.max(1, Math.ceil((result.retryAfterSeconds ?? 60) / 60));
      return {
        error: `Too many sign-in attempts. Try again in ${minutes} minute${minutes === 1 ? "" : "s"}.`,
        nonce,
      };
    }
    default:
      return { error: "That passcode is not correct.", nonce };
  }
}

/** Ends this session, or every session when the form asks for it. */
export async function signOutAction(formData: FormData): Promise<void> {
  await signOut({ everywhere: formData.get("scope") === "everywhere" });
  redirect(`${LOGIN_PATH}?signed-out=1`);
}
