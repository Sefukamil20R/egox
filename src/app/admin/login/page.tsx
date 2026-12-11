import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Wordmark } from "@/components/brand/logo";
import { AtlasDefs } from "@/components/geo/atlas-defs";
import { AtlasSvg } from "@/components/geo/atlas-svg";
import { getAdminSession } from "@/server/admin/session";
import { getServerEnv } from "@/server/env";
import { LoginForm } from "./login-form";

export const metadata: Metadata = { title: "Sign in" };

export default async function LoginPage({ searchParams }: PageProps<"/admin/login">) {
  if (await getAdminSession()) redirect("/admin");
  const enabled = getServerEnv().admin.enabled;
  const signedOut = (await searchParams)["signed-out"] === "1";

  return (
    <div className="grid min-h-dvh grid-cols-1 bg-white lg:grid-cols-2">
      <AtlasDefs />
      {/* Brand panel: a short band on phones, half the screen on large ones. */}
      <aside className="on-dark relative flex flex-col overflow-hidden bg-canopy-950 px-6 py-6 sm:px-10 lg:min-h-dvh lg:px-14 lg:py-10">
        <Link href="/" aria-label="E-GOX home" className="relative z-10 w-fit rounded-lg">
          <Wordmark tone="dark" />
        </Link>
        <div className="relative z-10 mt-10 max-w-md lg:mt-auto">
          <p className="eyebrow text-lime">Management</p>
          <p className="mt-4 font-display text-display-md font-semibold text-balance text-white lg:text-display-lg">
            Every project and tree, kept current.
          </p>
          <p className="mt-4 hidden text-[0.9375rem] leading-relaxed text-mint lg:block">
            Record monitoring visits, move projects through their lifecycle and correct statuses.
            Every change appears on the public site, the map and each tree&apos;s QR profile at
            once.
          </p>
        </div>
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-24 -bottom-16 hidden w-[36rem] opacity-60 lg:block"
        >
          <AtlasSvg tone="dark" />
        </div>
        <div aria-hidden="true" className="relative z-10 hidden h-24 lg:block" />
      </aside>

      <main id="main" className="flex items-center justify-center px-6 py-12 sm:px-10 lg:py-10">
        <div className="w-full max-w-sm">
          <h1 className="font-display text-display-sm font-semibold text-ink sm:text-display-md">
            Sign in
          </h1>
          <p className="mt-2 text-[0.9375rem] leading-relaxed text-ink-soft">
            Enter the management passcode.
          </p>
          <div className="mt-8">
            {enabled ? (
              <LoginForm signedOut={signedOut} />
            ) : (
              <div role="status" className="rounded-panel border border-line bg-cloud p-5 text-ink">
                <p className="font-semibold">Sign-in is not set up on this server.</p>
                <p className="mt-1.5 text-sm leading-relaxed text-ink-soft">
                  Set ADMIN_PASSCODE (12+ characters) and SESSION_SECRET (32+ characters) in the
                  server environment, then restart E-GOX.
                </p>
              </div>
            )}
          </div>
          <Link
            href="/"
            className="mt-10 inline-block text-sm font-medium text-ink-soft underline-offset-4 hover:text-ink hover:underline"
          >
            ← Back to the public site
          </Link>
        </div>
      </main>
    </div>
  );
}
