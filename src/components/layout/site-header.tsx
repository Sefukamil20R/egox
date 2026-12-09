import Link from "next/link";
import { Wordmark } from "@/components/brand/logo";
import { DemoStrip } from "./demo-strip";
import { MobileNav } from "./mobile-nav";
import { DesktopNav } from "./nav-links";

export function SiteHeader() {
  return (
    <>
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:rounded-control focus:bg-ink focus:px-4 focus:py-2.5 focus:text-paper"
      >
        Skip to content
      </a>
      <DemoStrip />
      <header className="sticky top-0 z-40 border-b border-rule bg-paper">
        <div className="relative page-container flex h-16 items-center justify-between gap-6">
          <Link href="/" className="rounded-sm">
            <Wordmark withDescriptor />
          </Link>
          <DesktopNav />
          <MobileNav />
        </div>
      </header>
    </>
  );
}
