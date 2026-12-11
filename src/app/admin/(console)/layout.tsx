import Link from "next/link";
import { Wordmark } from "@/components/brand/logo";
import { AdminNav } from "@/components/admin/admin-nav";
import { ScrollToTop } from "@/components/layout/scroll-to-top";
import { AccountMenu } from "@/components/admin/account-menu";
import { requireAdmin } from "@/server/admin/session";

/**
 * The signed-in dashboard. The session is checked here and again in every page
 * and action (layouts do not re-run on every navigation, so they are never the
 * only check).
 */
export default async function ConsoleLayout({ children }: LayoutProps<"/admin">) {
  const session = await requireAdmin();
  return (
    <div className="flex min-h-dvh flex-col bg-cloud lg:flex-row">
      <ScrollToTop />
      <a
        href="#admin-main"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:rounded-full focus:bg-canopy-900 focus:px-4 focus:py-2.5 focus:text-white"
      >
        Skip to content
      </a>

      {/* Small screens: brand bar with section tabs. */}
      <header className="on-dark sticky top-0 z-30 bg-canopy-950 lg:hidden">
        <div className="flex h-14 items-center justify-between gap-4 px-4 sm:px-6">
          <Link href="/admin" aria-label="E-GOX management overview" className="rounded-lg">
            <Wordmark tone="dark" />
          </Link>
          <AccountMenu expiresAt={session.expiresAt.toISOString()} compact />
        </div>
        <div className="px-3 pb-2.5 sm:px-5">
          <AdminNav layout="bar" />
        </div>
      </header>

      {/* Large screens: fixed sidebar. */}
      <aside className="on-dark sticky top-0 hidden h-dvh w-64 shrink-0 flex-col justify-between bg-canopy-950 px-4 py-6 lg:flex">
        <div className="flex flex-col gap-8">
          <Link href="/admin" aria-label="E-GOX management overview" className="rounded-lg px-2">
            <Wordmark tone="dark" />
          </Link>
          <div className="flex flex-col gap-3">
            <p className="px-3 text-sm font-medium text-mint-muted">Management</p>
            <AdminNav layout="sidebar" />
          </div>
        </div>
        <div className="border-t border-white/[0.08] pt-4">
          <AccountMenu expiresAt={session.expiresAt.toISOString()} />
        </div>
      </aside>

      <main
        id="admin-main"
        tabIndex={-1}
        className="flex min-w-0 flex-1 flex-col focus:outline-none"
      >
        {children}
      </main>
    </div>
  );
}
