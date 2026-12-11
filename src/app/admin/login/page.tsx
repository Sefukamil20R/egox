import { ArrowLeft } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Wordmark } from "@/components/brand/logo";
import { getAdminSession } from "@/server/admin/session";
import { getServerEnv } from "@/server/env";
import { LoginForm } from "./login-form";

export const metadata: Metadata = { title: "Sign in" };

export default async function LoginPage({ searchParams }: PageProps<"/admin/login">) {
  if (await getAdminSession()) redirect("/admin");
  const enabled = getServerEnv().admin.enabled;
  const signedOut = (await searchParams)["signed-out"] === "1";

  return (
    <main
      id="main"
      className="flex min-h-dvh flex-col items-center justify-center bg-cloud px-5 py-12"
    >
      <div className="w-full max-w-[25rem]">
        <Link href="/" aria-label="E-GOX home" className="mx-auto block w-fit rounded-lg">
          <Wordmark />
        </Link>

        <div className="mt-8 rounded-card border border-line bg-white p-7 shadow-soft sm:p-9">
          <h1 className="font-display text-[1.625rem] leading-tight font-semibold text-ink">
            Sign in to manage E-GOX
          </h1>
          <p className="mt-2 text-[0.9375rem] leading-relaxed text-ink-soft">
            Enter the management passcode to update projects, trees and monitoring visits.
          </p>
          <div className="mt-7">
            {enabled ? (
              <LoginForm signedOut={signedOut} />
            ) : (
              <div role="status" className="rounded-xl border border-line bg-cloud p-4 text-ink">
                <p className="font-semibold">Sign-in is not set up on this server.</p>
                <p className="mt-1.5 text-sm leading-relaxed text-ink-soft">
                  Set ADMIN_PASSCODE (12+ characters) and SESSION_SECRET (32+ characters) in the
                  server environment, then restart E-GOX.
                </p>
              </div>
            )}
          </div>
        </div>

        <Link
          href="/"
          className="mx-auto mt-6 flex w-fit items-center gap-1.5 rounded-md text-sm font-medium text-ink-soft underline-offset-4 hover:text-ink hover:underline"
        >
          <ArrowLeft aria-hidden="true" className="size-4" />
          Back to the public site
        </Link>
      </div>
    </main>
  );
}
