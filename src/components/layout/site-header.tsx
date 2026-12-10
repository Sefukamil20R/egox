"use client";

import { Map as MapIcon } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Wordmark } from "@/components/brand/logo";
import { MAP_VIEW_HREF } from "@/config/navigation";
import { cn } from "@/lib/utils";
import { MobileNav } from "./mobile-nav";
import { DesktopNav } from "./nav-links";

/** Pages that open with an immersive canopy band get a dark header to match. */
function hasDarkHeader(pathname: string) {
  return pathname === "/" || pathname === "/about" || /^\/projects\/[^/]+$/.test(pathname);
}

export function SiteHeader() {
  const pathname = usePathname();
  const tone = hasDarkHeader(pathname) ? "dark" : "light";

  return (
    <>
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:rounded-full focus:bg-canopy-900 focus:px-4 focus:py-2.5 focus:text-white"
      >
        Skip to content
      </a>
      <header
        data-tone={tone}
        className={cn(
          "sticky top-0 z-40 backdrop-blur-xl transition-colors duration-300",
          tone === "dark"
            ? "on-dark border-b border-white/[0.06] bg-canopy-950/85"
            : "border-b border-line bg-white/85",
        )}
      >
        <div className="relative page-container flex h-[4.5rem] items-center justify-between gap-6">
          <Link href="/" className="rounded-lg" aria-label="E-GOX home">
            <Wordmark tone={tone} />
          </Link>
          <DesktopNav tone={tone} />
          <div className="flex items-center gap-2">
            <Link
              href={MAP_VIEW_HREF}
              className={cn(
                "hidden h-10 items-center gap-2 rounded-full px-4 text-sm font-semibold transition-all duration-200 md:inline-flex",
                tone === "dark"
                  ? "bg-lime text-canopy-950 hover:bg-white"
                  : "bg-canopy-900 text-white hover:bg-canopy-700",
              )}
            >
              <MapIcon aria-hidden="true" className="size-4" />
              Open the map
            </Link>
            <MobileNav tone={tone} />
          </div>
        </div>
      </header>
    </>
  );
}
