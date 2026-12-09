"use client";

import { ArrowUpRight, Menu, X } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useId, useRef, useState } from "react";
import { PRIMARY_NAV } from "@/config/navigation";
import { cx } from "@/lib/cx";
import { isActive } from "./nav-links";

/**
 * Mobile navigation disclosure (below md). Accessible behaviour:
 * - the button exposes aria-expanded / aria-controls;
 * - Escape closes the panel and returns focus to the button;
 * - choosing a link or navigating closes the panel;
 * - the panel's links are in normal tab order directly after the button.
 */
export function MobileNav() {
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

  return (
    <div className="md:hidden">
      <button
        ref={buttonRef}
        type="button"
        aria-expanded={open}
        aria-controls={panelId}
        onClick={() => setOpen((value) => !value)}
        className="-mr-2 flex h-11 items-center gap-2 rounded-control px-3 text-[0.9375rem] font-medium text-ink transition-colors hover:bg-paper-sunken"
      >
        {open ? (
          <X aria-hidden="true" className="size-5" />
        ) : (
          <Menu aria-hidden="true" className="size-5" />
        )}
        {open ? "Close" : "Menu"}
      </button>

      <nav
        id={panelId}
        aria-label="Main"
        hidden={!open}
        className="absolute inset-x-0 top-full border-b border-rule bg-paper-raised shadow-float"
      >
        <ul className="page-container divide-y divide-rule py-2">
          {PRIMARY_NAV.map((item) => {
            const active = isActive(pathname, item.href);
            return (
              <li key={item.href}>
                <Link
                  href={item.href}
                  aria-current={active ? "page" : undefined}
                  onClick={() => setOpen(false)}
                  className="group flex min-h-14 items-center justify-between gap-4 py-3"
                >
                  <span>
                    <span
                      className={cx(
                        "block text-lg font-semibold",
                        active ? "text-moss-700" : "text-ink",
                      )}
                    >
                      {item.label}
                    </span>
                    <span className="block text-sm text-ink-muted">{item.description}</span>
                  </span>
                  <ArrowUpRight
                    aria-hidden="true"
                    className="size-5 text-ink-muted transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                  />
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>
    </div>
  );
}
