"use client";

import { ArrowRight, Map as MapIcon, Menu, X } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useId, useRef, useState } from "react";
import { MAP_VIEW_HREF, PRIMARY_NAV } from "@/config/navigation";
import { cn } from "@/lib/utils";
import { isActive } from "./nav-links";

/**
 * Mobile navigation disclosure (below md). Accessible behaviour:
 * - the button exposes aria-expanded / aria-controls;
 * - Escape closes the panel and returns focus to the button;
 * - choosing a link or navigating closes the panel;
 * - the panel's links are in normal tab order directly after the button.
 */
export function MobileNav({ tone }: { tone: "light" | "dark" }) {
  const [open, setOpen] = useState(false);
  const pathname = usePathname();
  const panelId = useId();
  const buttonRef = useRef<HTMLButtonElement>(null);

  // Close whenever the route changes (including back/forward navigation).
  const [lastPathname, setLastPathname] = useState(pathname);
  if (pathname !== lastPathname) {
    setLastPathname(pathname);
    setOpen(false);
  }

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setOpen(false);
        buttonRef.current?.focus();
      }
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [open]);

  const dark = tone === "dark";

  return (
    <div className="md:hidden">
      <button
        ref={buttonRef}
        type="button"
        aria-expanded={open}
        aria-controls={panelId}
        onClick={() => setOpen((value) => !value)}
        className={cn(
          "-mr-1 flex h-10 items-center gap-2 rounded-full px-4 text-sm font-semibold transition-[background-color,scale] duration-200 outline-none focus-visible:ring-2 focus-visible:ring-lime active:scale-95",
          dark ? "bg-white/[0.08] text-white" : "bg-cloud text-ink",
        )}
      >
        <span aria-hidden="true" className="relative size-4">
          <Menu
            className={cn(
              "absolute inset-0 size-4 transition-[opacity,rotate,scale] duration-300 ease-[var(--ease-out-soft)]",
              open ? "scale-50 rotate-90 opacity-0" : "opacity-100",
            )}
          />
          <X
            className={cn(
              "absolute inset-0 size-4 transition-[opacity,rotate,scale] duration-300 ease-[var(--ease-out-soft)]",
              open ? "opacity-100" : "scale-50 -rotate-90 opacity-0",
            )}
          />
        </span>
        {open ? "Close" : "Menu"}
      </button>

      <nav
        id={panelId}
        aria-label="Main"
        hidden={!open}
        className={cn(
          "absolute inset-x-0 top-full h-[calc(100dvh-4.5rem)] animate-in overflow-y-auto duration-300 ease-[var(--ease-out-soft)] fade-in slide-in-from-top-3",
          dark ? "bg-canopy-950" : "bg-white",
        )}
      >
        <ul className="page-container space-y-2 py-6">
          {PRIMARY_NAV.map((item, index) => {
            const active = isActive(pathname, item.href);
            return (
              <li
                key={item.href}
                className="motion-safe:animate-[intro-up_0.35s_var(--ease-out-soft)_both]"
                style={{ animationDelay: `${60 + index * 45}ms` }}
              >
                <Link
                  href={item.href}
                  aria-current={active ? "page" : undefined}
                  onClick={() => setOpen(false)}
                  className={cn(
                    "group flex min-h-16 items-center justify-between gap-4 rounded-2xl px-5 py-4 transition-colors",
                    dark
                      ? "bg-white/[0.04] hover:bg-white/[0.08]"
                      : "bg-cloud hover:bg-cloud-strong",
                  )}
                >
                  <span>
                    <span
                      className={cn(
                        "block font-display text-2xl font-semibold tracking-tight",
                        dark
                          ? active
                            ? "text-lime"
                            : "text-white"
                          : active
                            ? "text-canopy-600"
                            : "text-ink",
                      )}
                    >
                      {item.label}
                    </span>
                    <span className={cn("block text-sm", dark ? "text-mint" : "text-ink-muted")}>
                      {item.description}
                    </span>
                  </span>
                  <ArrowRight
                    aria-hidden="true"
                    className={cn(
                      "size-5 transition-transform group-hover:translate-x-0.5",
                      dark ? "text-mint" : "text-ink-muted",
                    )}
                  />
                </Link>
              </li>
            );
          })}
          <li
            className="pt-4 motion-safe:animate-[intro-up_0.35s_var(--ease-out-soft)_both]"
            style={{ animationDelay: `${60 + PRIMARY_NAV.length * 45}ms` }}
          >
            <Link
              href={MAP_VIEW_HREF}
              onClick={() => setOpen(false)}
              className={cn(
                "flex h-14 items-center justify-center gap-2 rounded-full text-base font-semibold transition-transform active:scale-[0.98]",
                dark ? "bg-lime text-canopy-950" : "bg-canopy-900 text-white",
              )}
            >
              <MapIcon aria-hidden="true" className="size-4" />
              Open the map
            </Link>
          </li>
        </ul>
      </nav>
    </div>
  );
}
